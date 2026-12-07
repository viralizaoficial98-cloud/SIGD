import { NAVIGATION, type NavGroup } from "@/config/navigation";
import { canAccessRoute, type AccessContext } from "@/lib/permissions";

/** Menu principal visível para o perfil: grupos ocultos ao perfil e rotas sem acesso são removidos. */
export function visibleNavigation(ctx: AccessContext | null): NavGroup[] {
  return NAVIGATION.filter((g) => !(ctx && g.hideFor?.includes(ctx.role.id)))
    .map((g) => ({ ...g, label: (ctx && g.labelFor?.[ctx.role.id]) || g.label, items: g.items.filter((i) => !(ctx && i.hideFor?.includes(ctx.role.id)) && canAccessRoute(ctx, i.href)) }))
    .filter((g) => g.items.length > 0);
}
