import { NAVIGATION, type NavGroup } from "@/config/navigation";
import { canAccessRoute, type AccessContext } from "@/lib/permissions";

/** Menu principal visível para o perfil: grupos ocultos ao perfil e rotas sem acesso são removidos. */
export function visibleNavigation(ctx: AccessContext | null): NavGroup[] {
  return NAVIGATION.filter((g) => !(ctx && g.hideFor?.includes(ctx.role.id)))
    .map((g) => ({ ...g, items: g.items.filter((i) => canAccessRoute(ctx, i.href)) }))
    .filter((g) => g.items.length > 0);
}
