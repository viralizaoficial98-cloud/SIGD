# Publicação no VPS (cPanel/WHM · Apache · PM2)

Guia para publicar o frontend **ALFA 5 — Gestão Documental** no VPS da VIRALIZA, sem afectar as outras aplicações alojadas (ViralizaHost, Residencial Laguna, …).

> **Âmbito:** aplicação exclusivamente frontend (Next.js). Não há backend, base de dados nem persistência documental. O login da aplicação é apenas uma selecção de utilizador **sem segurança real**. Por isso, o subdomínio deve ser protegido pelo Apache (secção 8).

| Parâmetro | Valor previsto | Validar no VPS |
| --- | --- | --- |
| Subdomínio | `alfa5-demo.viralizahost.com` | DNS e conta cPanel |
| Conta cPanel | `viralizahost` | `ls /var/cpanel/users/` |
| Directório da aplicação | `/var/www/alfa5-demo` | Criado pelo root e entregue ao utilizador do PM2 (secção 3) |
| Raiz web do subdomínio | `/home/viralizahost/alfa5-demo.viralizahost.com` | **Diferente** do directório da aplicação |
| Processo PM2 | `alfa5-demo` | Nome livre em `pm2 list` |
| Endereço e porta | `127.0.0.1:3015` | Porta livre (secção 2) |
| Node.js | 20.9 ou superior (CI usa 22) | `node -v` |

O código fonte **nunca** deve ficar dentro da raiz web: o Apache serve apenas `/.well-known/` (validação SSL) a partir dela. Todo o resto é encaminhado para o Next.js.

Salvo indicação em contrário, os comandos são executados com a conta `viralizahost` (SSH ou *cPanel → Terminal*). Os blocos que começam por `# (root)` exigem `root` (SSH ou *WHM → Terminal*).

---

## 1. Verificações prévias (só leitura)

```bash
# Utilizador que executa o PM2 existente (usar o MESMO utilizador para esta aplicação)
ps -eo user,pid,cmd | grep -E "PM2 v[0-9]" | grep -v grep
```

```bash
# Versões disponíveis para esse utilizador
node -v && npm -v && pm2 -v && git --version
```

```bash
# Aplicações PM2 actuais (registar o estado antes de qualquer alteração)
pm2 list
```

```bash
# Módulos Apache necessários: proxy, proxy_http, headers, rewrite, auth_basic, authn_file, authz_user
# (root)
httpd -M | grep -E "proxy_module|proxy_http_module|headers_module|rewrite_module|auth_basic_module|authn_file_module|authz_user_module"
```

```bash
# Como estão publicadas as outras aplicações (seguir o mesmo padrão; NÃO editar estes ficheiros)
# (root)
ls -R /etc/apache2/conf.d/userdata/
```

Se faltar algum módulo Apache, activá-lo em *WHM → EasyApache 4* (`mod_proxy`, `mod_proxy_http`, `mod_headers`). Isto altera o Apache de todo o servidor: fazê-lo numa janela de manutenção. Se a ViralizaHost e o Residencial Laguna já usam *reverse proxy*, os módulos já estão activos.

Se o `node -v` for inferior a 20.9, **não** actualizar o Node global, que é usado pelas outras aplicações. Pedir orientação antes de continuar.

## 2. Confirmar que a porta 3015 está livre

```bash
ss -ltnp | grep -E ':3015\b' || echo "Porta 3015 livre"
```

```bash
# (root)
lsof -nP -iTCP:3015 -sTCP:LISTEN || echo "Nenhum processo a escutar na 3015"
```

```bash
curl -s -m 3 -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3015/ ; echo "(000 = nada a responder)"
```

```bash
# Portas usadas pelas aplicações PM2 do utilizador e referências à 3015 nos proxies do Apache
pm2 jlist | grep -oE '"PORT":"?[0-9]+' | sort -u
```

```bash
# (root)
grep -rn "3015" /etc/apache2/conf.d/userdata/ || echo "3015 não referida nos includes"
```

Se a porta estiver ocupada, escolher outra (ex.: 3013). Repetir as verificações e usar essa porta no `.env` (secção 5) e no include do Apache (secção 7). A porta **não** deve ser aberta na firewall: a aplicação só escuta em `127.0.0.1`.

## 3. Clonar o repositório privado (chave de implementação só de leitura)

```bash
test -e /var/www/alfa5-demo && echo "ATENÇÃO: o directório já existe — confirmar o conteúdo antes de continuar" || echo "Directório livre"
```

O directório `/var/www/alfa5-demo` é criado pelo `root` e entregue ao utilizador que executa o PM2 (o mesmo da secção 1), para que a aplicação nunca corra como `root`:

```bash
# (root) — substituir UTILIZADOR_PM2 pelo utilizador identificado na secção 1
install -d -o UTILIZADOR_PM2 -g UTILIZADOR_PM2 -m 750 /var/www/alfa5-demo
```

O directório fica fora da raiz web do subdomínio: o Apache não serve ficheiros dele, apenas encaminha os pedidos para `127.0.0.1:3015`.

Criar uma chave SSH dedicada, sem palavra-passe, apenas para este repositório:

```bash
ssh-keygen -t ed25519 -C "alfa5-demo deploy key" -f ~/.ssh/alfa5_sigd_deploy -N ""
```

```bash
cat ~/.ssh/alfa5_sigd_deploy.pub
```

No GitHub, em *viralizaoficial98-cloud/SIGD → Settings → Deploy keys → Add deploy key*, colar a chave pública com o título «VPS alfa5-demo». Manter **Allow write access desactivado**.

Configurar um alias SSH, para não interferir com outras chaves do utilizador:

```bash
cat >> ~/.ssh/config <<'EOF'

Host github-alfa5-sigd
  HostName github.com
  User git
  IdentityFile ~/.ssh/alfa5_sigd_deploy
  IdentitiesOnly yes
EOF
```

```bash
chmod 700 ~/.ssh && chmod 600 ~/.ssh/config ~/.ssh/alfa5_sigd_deploy
```

```bash
ssh -T github-alfa5-sigd
```

A resposta esperada é *«Hi viralizaoficial98-cloud/SIGD! You've successfully authenticated…»*. Se a porta 22 de saída estiver bloqueada, usar `HostName ssh.github.com` e `Port 443` no bloco acima.

```bash
git clone --branch main git@github-alfa5-sigd:viralizaoficial98-cloud/SIGD.git /var/www/alfa5-demo
```

## 4. Instalar e compilar

```bash
cd /var/www/alfa5-demo && npm ci
```

```bash
cd /var/www/alfa5-demo && npm run build
```

Validação opcional antes de publicar:

```bash
cd /var/www/alfa5-demo && npm run typecheck && npm run lint && npm test
```

## 5. Configuração (`.env`)

```bash
cd /var/www/alfa5-demo && cp .env.example .env && chmod 600 .env
```

Ajustar `PORT` se a 3015 não estiver livre. A aplicação não usa credenciais: **não** colocar chaves, tokens nem palavras-passe neste ficheiro.

| Variável | Omissão | Função |
| --- | --- | --- |
| `PORT` | `3015` | Porta local do Next.js |
| `APP_HOST` | `127.0.0.1` | Endereço de escuta (manter local) |
| `NEXT_TELEMETRY_DISABLED` | `1` | Sem telemetria do Next.js |

O `ecosystem.config.cjs` lê estes valores do `.env`. As variáveis da shell têm prioridade e, na falta de ambos, aplicam-se as omissões.

## 6. Iniciar com o PM2 (apenas `alfa5-demo`)

```bash
cd /var/www/alfa5-demo && pm2 start ecosystem.config.cjs --only alfa5-demo
```

```bash
pm2 describe alfa5-demo | grep -E "status|script args|node env|restarts"
```

```bash
curl -sI http://127.0.0.1:3015/login | grep -iE "^HTTP|x-robots-tag"
```

Em `script args` deve figurar exactamente `start --hostname 127.0.0.1 --port 3015`, sem repetições: o PM2 executa o binário do Next.js directamente (não `npm start`), pelo que os argumentos não são duplicados.

Se já existir um processo `alfa5-demo` criado com uma configuração anterior (por exemplo, com argumentos duplicados), recriá-lo **apenas a ele** a partir do ficheiro:

```bash
cd /var/www/alfa5-demo && pm2 delete alfa5-demo && pm2 start ecosystem.config.cjs --only alfa5-demo
```

São esperados `HTTP/1.1 200 OK` e `X-Robots-Tag: noindex, nofollow, …`. Depois, guardar a lista de processos para o arranque automático:

```bash
pm2 list
```

```bash
pm2 save
```

O `pm2 save` grava **todos** os processos que estão em execução nesse momento. Confirmar com o `pm2 list` acima que as outras aplicações estão no estado esperado (`online`). Se o arranque automático do PM2 ainda não estiver configurado para este utilizador (`systemctl list-units | grep pm2`), seguir as instruções de `pm2 startup` com o administrador do servidor.

### Comandos PM2 só para esta aplicação

| Acção | Comando |
| --- | --- |
| Estado | `pm2 describe alfa5-demo` |
| Registos em tempo real | `pm2 logs alfa5-demo` |
| Últimas 200 linhas | `pm2 logs alfa5-demo --lines 200 --nostream` |
| Só erros | `pm2 logs alfa5-demo --err --lines 100 --nostream` |
| Recarregar (após compilação ou alteração do `.env`) | `pm2 reload ecosystem.config.cjs --only alfa5-demo --update-env` |
| Reiniciar | `pm2 restart alfa5-demo` |
| Parar | `pm2 stop alfa5-demo` |
| Monitorização | `pm2 monit` (só leitura) |
| Limpar os registos desta aplicação | `pm2 flush alfa5-demo` |

Os registos ficam em `~/.pm2/logs/alfa5-demo-out.log` e `~/.pm2/logs/alfa5-demo-error.log`.

**Nunca usar** `pm2 restart all`, `pm2 reload all`, `pm2 stop all`, `pm2 delete all`, `pm2 kill`, `pm2 update` nem `pm2 flush` sem nome: afectam as outras aplicações. `pm2 reload alfa5-demo` sem o ficheiro ecosystem **não** aplica uma nova porta.

## 7. Subdomínio, SSL e reverse proxy

### 7.1 DNS e subdomínio no cPanel

1. **DNS:** se a zona `viralizahost.com` for gerida neste cPanel, o registo é criado automaticamente. Se a zona estiver noutro fornecedor (Hostinger, Cloudflare, …), criar o registo `A alfa5-demo → <IP do VPS>` e confirmar com `dig +short alfa5-demo.viralizahost.com`.
2. Em *cPanel → Domínios → Criar um novo domínio*:
   - **Domínio:** `alfa5-demo.viralizahost.com`.
   - **Desmarcar** «Partilhar a raiz do documento».
   - **Raiz do documento:** `alfa5-demo.viralizahost.com` (fica `/home/viralizahost/alfa5-demo.viralizahost.com`). Nunca apontar para `alfa5-sigd`.
3. Não colocar ficheiros na raiz do documento. Ela serve apenas as validações do SSL.

### 7.2 Certificado SSL (AutoSSL)

1. Em *WHM → SSL/TLS → Manage AutoSSL*, confirmar o fornecedor activo (Let's Encrypt ou Sectigo) e que a conta `viralizahost` tem AutoSSL permitido.
2. Em *cPanel → Segurança → Estado SSL/TLS*, seleccionar `alfa5-demo.viralizahost.com` (e `www.` se existir) e escolher **Executar AutoSSL**. Em alternativa, como root:

```bash
# (root)
/usr/local/cpanel/bin/autossl_check --user=viralizahost
```

3. Aguardar o estado «AutoSSL Domain Validated» e o cadeado verde. A renovação é automática.

Os includes abaixo excluem `/.well-known/` do proxy e da palavra-passe, para que as renovações do AutoSSL continuem a funcionar.

### 7.3 Reverse proxy (includes por domínio do cPanel/EasyApache 4)

Não editar o `httpd.conf`, que o cPanel regenera. Usar os directórios de include por utilizador e domínio, que sobrevivem às reconstruções da configuração. Os ficheiros só se aplicam a este subdomínio.

```bash
# (root)
mkdir -p /etc/apache2/conf.d/userdata/ssl/2_4/viralizahost/alfa5-demo.viralizahost.com
```

```bash
# (root)
mkdir -p /etc/apache2/conf.d/userdata/std/2_4/viralizahost/alfa5-demo.viralizahost.com
```

**HTTPS:** criar o ficheiro `/etc/apache2/conf.d/userdata/ssl/2_4/viralizahost/alfa5-demo.viralizahost.com/alfa5-demo.conf`.

```apache
# ALFA 5 — Gestão Documental (PM2: alfa5-demo) · reverse proxy para o Next.js local
# Se a porta for alterada no .env, alterar também as duas linhas ProxyPass/ProxyPassReverse.

<IfModule mod_proxy.c>
    ProxyRequests Off
    ProxyPreserveHost On
    ProxyTimeout 60

    # Validações do AutoSSL/DCV servidas pela raiz do documento (não encaminhar)
    ProxyPass /.well-known/ !

    ProxyPass        / http://127.0.0.1:3015/ retry=0 timeout=60
    ProxyPassReverse / http://127.0.0.1:3015/
</IfModule>

<IfModule mod_headers.c>
    RequestHeader set X-Forwarded-Proto "https"
    RequestHeader set X-Forwarded-Port "443"

    # Não indexar (também nas respostas 401/erro geradas pelo Apache)
    Header unset X-Robots-Tag
    Header always set X-Robots-Tag "noindex, nofollow, noarchive, nosnippet"
    Header always set X-Content-Type-Options "nosniff"
    Header always set X-Frame-Options "SAMEORIGIN"
    Header always set Referrer-Policy "strict-origin-when-cross-origin"
    Header always set Strict-Transport-Security "max-age=31536000"
</IfModule>

# Protecção de acesso (secção 8) — independente do login do frontend
<Location "/">
    AuthType Basic
    AuthName "ALFA 5 - Acesso restrito"
    AuthBasicProvider file
    AuthUserFile "/home/viralizahost/.htpasswds/alfa5-demo/passwd"
    Require valid-user
</Location>

# AutoSSL: validações sem palavra-passe
<Location "/.well-known/">
    Require all granted
</Location>
```

**HTTP:** criar o ficheiro `/etc/apache2/conf.d/userdata/std/2_4/viralizahost/alfa5-demo.viralizahost.com/alfa5-demo.conf`. Redirecciona para HTTPS, excepto as validações SSL.

```apache
# ALFA 5 — Gestão Documental · HTTP → HTTPS (excepto validações AutoSSL)
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteCond %{REQUEST_URI} !^/\.well-known/
    RewriteRule ^/(.*)$ https://alfa5-demo.viralizahost.com/$1 [R=301,L]
</IfModule>
<IfModule mod_headers.c>
    Header always set X-Robots-Tag "noindex, nofollow, noarchive, nosnippet"
</IfModule>
```

Activar os includes, validar a sintaxe e só depois aplicar:

```bash
# (root)
/usr/local/cpanel/scripts/ensure_vhost_includes --user=viralizahost
```

```bash
# (root)
apachectl -t
```

Só se o resultado for `Syntax OK`:

```bash
# (root)
/usr/local/cpanel/scripts/restartsrv_httpd
```

Se `apachectl -t` indicar erros, **não** reiniciar. Mover os dois `alfa5-demo.conf` para fora destes directórios e repetir `ensure_vhost_includes`: a configuração volta ao estado anterior sem afectar os outros sites.

## 8. Protecção de acesso pelo Apache

O login da aplicação é simulado e não protege nada. O acesso ao subdomínio é protegido por **autenticação HTTP Basic** no Apache, aplicada antes de qualquer pedido chegar ao Next.js.

```bash
# (root)
mkdir -p /home/viralizahost/.htpasswds/alfa5-demo
```

Criar o primeiro utilizador (`-c` cria o ficheiro e `-B` usa bcrypt). A palavra-passe é pedida de forma interactiva e não fica no histórico:

```bash
# (root)
htpasswd -c -B /home/viralizahost/.htpasswds/alfa5-demo/passwd alfa5
```

Para acrescentar utilizadores, **sem** `-c`, que apagaria os existentes:

```bash
# (root)
htpasswd -B /home/viralizahost/.htpasswds/alfa5-demo/passwd outro.utilizador
```

Para remover um utilizador:

```bash
# (root)
htpasswd -D /home/viralizahost/.htpasswds/alfa5-demo/passwd outro.utilizador
```

Ajustar o dono e as permissões (o Apache do cPanel lê com o grupo `nobody`):

```bash
# (root)
chown viralizahost:nobody /home/viralizahost/.htpasswds/alfa5-demo/passwd && chmod 640 /home/viralizahost/.htpasswds/alfa5-demo/passwd
```

Notas:

- A *Privacidade de directórios* do cPanel (`.htaccess`) **não** protege esta aplicação: os pedidos encaminhados pelo `ProxyPass` não passam pela raiz do documento. A protecção tem de estar no include (secção 7.3).
- Partilhar as credenciais por um canal seguro. Nunca as colocar no repositório, no `.env` nem na documentação.
- Opcionalmente, restringir também por IP dentro de `<Location "/">`, substituindo `Require valid-user` por um bloco `<RequireAll>` (ex.: `Require ip 203.0.113.10` e `Require valid-user`).

## 9. Verificação final

```bash
curl -sI https://alfa5-demo.viralizahost.com/login | grep -iE "^HTTP|www-authenticate|x-robots-tag"
```

São esperados `401` e `WWW-Authenticate: Basic`. Com credenciais:

```bash
curl -sI -u alfa5 https://alfa5-demo.viralizahost.com/login | grep -iE "^HTTP|x-robots-tag"
```

São esperados `200` e `X-Robots-Tag: noindex, nofollow`. O redireccionamento de HTTP deve dar `301` para HTTPS:

```bash
curl -sI http://alfa5-demo.viralizahost.com/ | grep -iE "^HTTP|location"
```

A porta não pode estar acessível do exterior. Num computador externo, `curl -m 5 http://<IP do VPS>:3015/` deve falhar.

```bash
pm2 list
```

Confirmar que as outras aplicações continuam `online` e com o mesmo número de reinícios registado na secção 1.

No navegador, abrir `https://alfa5-demo.viralizahost.com`, autenticar e seleccionar um utilizador no ecrã de entrada.

## 10. Não indexação

A plataforma não deve aparecer em motores de pesquisa. Está garantido em quatro níveis:

1. **Metadados:** `<meta name="robots" content="noindex, nofollow, nocache">` em todas as páginas (`src/app/layout.tsx`).
2. **Cabeçalho do Next.js:** `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` em todas as respostas (`next.config.ts`).
3. **`/robots.txt`:** `Disallow: /` para todos os agentes (`src/app/robots.ts`).
4. **Apache:** `X-Robots-Tag` também nas respostas 401 e de erro, e acesso protegido por palavra-passe.

## 11. Actualizações futuras (GitHub → VPS)

Publicar apenas código que já está em `main` com os checks do GitHub Actions concluídos com sucesso.

```bash
cd /var/www/alfa5-demo && git rev-parse --short HEAD | tee ~/.alfa5-demo-versao-anterior
```

O directório não pode ter alterações locais; a saída do comando seguinte tem de estar vazia:

```bash
cd /var/www/alfa5-demo && git status --short
```

```bash
cd /var/www/alfa5-demo && git fetch origin main && git log --oneline HEAD..origin/main
```

```bash
cd /var/www/alfa5-demo && git merge --ff-only origin/main
```

```bash
cd /var/www/alfa5-demo && npm ci && npm run build
```

Só se a compilação terminar sem erros:

```bash
cd /var/www/alfa5-demo && pm2 reload ecosystem.config.cjs --only alfa5-demo --update-env
```

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3015/login && pm2 logs alfa5-demo --lines 30 --nostream
```

Durante o `npm run build`, a aplicação em execução pode responder com erros durante alguns segundos (a pasta `.next` é substituída). Para evitar esse efeito, publicar fora das horas de utilização.

### Reverter para a versão anterior

```bash
cd /var/www/alfa5-demo && git reset --hard "$(cat ~/.alfa5-demo-versao-anterior)" && npm ci && npm run build && pm2 reload ecosystem.config.cjs --only alfa5-demo --update-env
```

## 12. Remover a aplicação (se necessário)

```bash
pm2 delete alfa5-demo && pm2 save
```

Depois, como root, mover os dois ficheiros `alfa5-demo.conf` dos includes, executar `ensure_vhost_includes --user=viralizahost`, `apachectl -t` e `restartsrv_httpd`, e remover o subdomínio no cPanel. As outras aplicações não são afectadas.
