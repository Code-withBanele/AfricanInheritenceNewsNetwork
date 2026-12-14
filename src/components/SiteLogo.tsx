import builtInLogo from "@/imports/Frame1/f9eb0c431aeee7540324fcfe5f4dba822951b059.png";
import { useSite } from "@/lib/hooks";

export default function SiteLogo({ className }: { className: string }) {
  const { logo, name } = useSite();
  return <img src={logo ? `${logo.src}?w=320` : builtInLogo} alt={name} className={className} />;
}
