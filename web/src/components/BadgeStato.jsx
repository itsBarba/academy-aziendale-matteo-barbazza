import { Badge } from "@/components/ui/badge";
import { COLORI_STATO } from "@/stati";

function BadgeStato({ stato }) {
  return <Badge className={COLORI_STATO[stato]}>{stato}</Badge>;
}

export default BadgeStato;
