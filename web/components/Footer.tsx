import { EXPLORER_URL, TOKEN_ADDRESS, VAULT_ADDRESS } from "@/lib/chain";
import { SOURCE_URL } from "@/lib/map";

const LINKS = [
  { name: "Source code", href: SOURCE_URL },
  { name: "Security review", href: `${SOURCE_URL}/blob/main/docs/AUDIT.md` },
  { name: "Vault contract", href: `${EXPLORER_URL}/address/${VAULT_ADDRESS}#code` },
  { name: "dUSDT contract", href: `${EXPLORER_URL}/address/${TOKEN_ADDRESS}#code` },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-zone">
      <ul className="mx-auto flex max-w-7xl flex-wrap gap-x-6 px-4 py-4 sm:px-6">
        {LINKS.map((link) => (
          <li key={link.name}>
            <a href={link.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline">
              {link.name}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
