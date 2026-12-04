// Web'de klavyeyle gezinirken odak halkası: kök .rnw-focus-eri içindeki
// :focus-visible elemanlarına ince coral halka çizer. Native'de hiçbir şey yapmaz.
import { useEffect } from "react";

const STIL = `
.rnw-focus-eri *:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px #FDFBF7, 0 0 0 4px #D95A3A;
  border-radius: 6px;
}
`;

export default function OdakEriti() {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const stil = document.createElement("style");
    stil.textContent = STIL;
    document.head.appendChild(stil);
    return () => stil.remove();
  }, []);
  return null;
}
