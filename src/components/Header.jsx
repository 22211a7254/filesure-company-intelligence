
import { ShieldCheck, FileText } from "lucide-react";

export default function Header({ company }) {
  return (
    <header className="topbar">
      <a href="#overview" className="brand" aria-label="FileSure home">
        <span className="brand-icon">
          <ShieldCheck size={23} />
        </span>
        <span>filesure<span className="brand-dot">.</span></span>
      </a>

      <div className="topbar-right">
        <span className="source-label">
          <FileText size={15} />
          Company records
        </span>
        <span className="demo-pill">DEMO DATA</span>
      </div>
    </header>
  );
}
