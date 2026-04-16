import { useState, useRef, useMemo, type ReactNode } from 'react';
import { 
  Clipboard, 
  Trash2, 
  Download, 
  MapPin, 
  Copy, 
  Check, 
  FileText, 
  Table as TableIcon,
  FileDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CoordinatePair {
  id: number;
  latitude: string;
  longitude: string;
  combined: string;
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [coordinates, setCoordinates] = useState<CoordinatePair[]>([]);
  const [isCopying, setIsCopying] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const stats = useMemo(() => {
    return {
      total: coordinates.length,
    };
  }, [coordinates]);

  const handleExtract = () => {
    if (!inputText.trim()) return;

    // Pattern for matching longitude, latitude pairs
    // Typical KML: longitude,latitude[,altitude]
    // We match -123.456,45.678 or similar
    const regex = /(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/g;
    const matches = Array.from(inputText.matchAll(regex));

    const extracted: CoordinatePair[] = [];
    const seen = new Set<string>();
    let idCounter = 1;

    matches.forEach((match) => {
      const lon = match[1];
      const lat = match[2];
      
      // Basic validation (Lat: -90 to 90, Lon: -180 to 180)
      const latNum = parseFloat(lat);
      const lonNum = parseFloat(lon);

      if (isNaN(latNum) || isNaN(lonNum)) return;
      if (latNum < -90 || latNum > 90) return;
      if (lonNum < -180 || lonNum > 180) return;

      const combined = `${lat},${lon}`;
      
      if (!seen.has(combined)) {
        seen.add(combined);
        extracted.push({
          id: idCounter++,
          latitude: lat,
          longitude: lon,
          combined: combined,
        });
      }
    });

    setCoordinates(extracted);
  };

  const handleClear = () => {
    setInputText('');
    setCoordinates([]);
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopying(id);
      setTimeout(() => setIsCopying(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const copyColumn = (key: keyof CoordinatePair) => {
    const text = coordinates.map(c => c[key]).join('\n');
    handleCopy(text, `column-${String(key)}`);
  };

  const copyEntireTable = () => {
    const header = "Serial\tLatitude\tLongitude\tCombined\n";
    const body = coordinates.map(c => `${c.id}\t${c.latitude}\t${c.longitude}\t${c.combined}`).join('\n');
    handleCopy(header + body, 'copy-table');
  };

  const exportToCSV = () => {
    const header = "Serial,Latitude,Longitude,Combined\n";
    const body = coordinates.map(c => `${c.id},${c.latitude},${c.longitude},${c.combined}`).join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "extracted_coordinates.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToTXT = () => {
    const body = coordinates.map(c => c.combined).join('\n');
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "extracted_coordinates.txt");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(coordinates.map(c => ({
      Serial: c.id,
      Latitude: c.latitude,
      Longitude: c.longitude,
      Combined: c.combined
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Coordinates");
    XLSX.writeFile(wb, "extracted_coordinates.xlsx");
  };

  return (
    <div className="min-h-screen bg-bg-dark text-text-primary flex flex-col font-sans">
      {/* Header */}
      <header className="px-8 py-4 bg-surface border-b border-border-theme flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="text-accent">
            <MapPin size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            KML <span className="text-accent">Extractor</span>
          </h1>
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs font-mono text-text-secondary">
          v2.4.0 • PRODUCTION
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6 p-6">
        {/* Left Panel: Input */}
        <section className="bg-surface rounded-xl border border-border-theme flex flex-col h-full overflow-hidden">
          <div className="px-5 py-4 bg-surface-light border-b border-border-theme flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary">Input Data</h2>
          </div>
          <div className="p-5 flex-1 flex flex-col gap-4 min-h-[400px]">
            <textarea
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste KML, XML, or coordinate strings here...&#10;Example: -116.985588,47.716142"
              className="w-full flex-1 bg-bg-dark border border-border-theme rounded-lg p-4 font-mono text-[13px] leading-relaxed text-text-primary focus:border-accent focus:ring-1 focus:ring-accent outline-none resize-none placeholder:text-text-secondary/50"
            />
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleExtract}
                className="bg-accent hover:brightness-110 text-black px-4 py-3 rounded-lg font-bold text-sm transition-all shadow-sm active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <Clipboard size={16} />
                Extract
              </button>
              <button
                onClick={handleClear}
                className="bg-surface-light hover:bg-[#2d3238] text-text-primary border border-border-theme px-4 py-3 rounded-lg font-bold text-sm transition-all shadow-sm active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <Trash2 size={16} />
                Clear
              </button>
            </div>
          </div>
        </section>

        {/* Right Panel: Results */}
        <section className="bg-surface rounded-xl border border-border-theme flex flex-col h-full overflow-hidden">
          <div className="px-5 py-4 bg-surface-light border-b border-border-theme flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary">Extraction Results</h2>
            {coordinates.length > 0 && (
              <button
                onClick={copyEntireTable}
                className={cn(
                  "text-[11px] px-3 py-1.5 rounded-md font-bold transition-all border border-border-theme",
                  isCopying === 'copy-table' ? "bg-success-theme/20 text-success-theme border-success-theme/40" : "bg-bg-dark text-accent hover:border-accent"
                )}
              >
                {isCopying === 'copy-table' ? 'Copied Table!' : 'Copy Entire Table'}
              </button>
            )}
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            <AnimatePresence mode="wait">
              {coordinates.length > 0 ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col h-full"
                >
                  {/* Stats Bar */}
                  <div className="px-5 py-3 bg-accent-soft border-b border-border-theme">
                    <span className="text-xs font-bold text-accent uppercase tracking-wide">
                      Identified: {stats.total} Unique Coordinate Pairs
                    </span>
                  </div>

                  {/* Action Row */}
                  <div className="px-5 py-3 flex flex-wrap gap-2 bg-surface">
                    <QuickCopyButton 
                      onClick={() => copyColumn('latitude')} 
                      label="Copy All Latitudes" 
                      active={isCopying === 'column-latitude'}
                    />
                    <QuickCopyButton 
                      onClick={() => copyColumn('longitude')} 
                      label="Copy All Longitudes" 
                      active={isCopying === 'column-longitude'}
                    />
                    <QuickCopyButton 
                      onClick={() => copyColumn('combined')} 
                      label="Copy All Combined" 
                      active={isCopying === 'column-combined'}
                    />
                  </div>

                  {/* Table Container */}
                  <div className="flex-1 overflow-auto">
                    <table className="w-full text-left border-collapse min-w-[600px]">
                      <thead className="sticky top-0 z-10">
                        <tr className="bg-surface-light shadow-sm">
                          <th className="px-5 py-4 text-[11px] font-bold uppercase tracking-wider text-text-secondary border-b-2 border-border-theme w-16">#</th>
                          <th className="px-5 py-4 text-[11px] font-bold uppercase tracking-wider text-text-secondary border-b-2 border-border-theme">
                            <div className="flex items-center gap-2 justify-between group">
                              Latitude
                              <button onClick={() => copyColumn('latitude')} className="opacity-40 group-hover:opacity-100 hover:text-accent p-1 bg-bg-dark rounded transition-opacity" title="Copy Column"><Copy size={10} /></button>
                            </div>
                          </th>
                          <th className="px-5 py-4 text-[11px] font-bold uppercase tracking-wider text-text-secondary border-b-2 border-border-theme">
                            <div className="flex items-center gap-2 justify-between group">
                              Longitude
                              <button onClick={() => copyColumn('longitude')} className="opacity-40 group-hover:opacity-100 hover:text-accent p-1 bg-bg-dark rounded transition-opacity" title="Copy Column"><Copy size={10} /></button>
                            </div>
                          </th>
                          <th className="px-5 py-4 text-[11px] font-bold uppercase tracking-wider text-text-secondary border-b-2 border-border-theme">
                            <div className="flex items-center gap-2 justify-between group">
                              Combined
                              <button onClick={() => copyColumn('combined')} className="opacity-40 group-hover:opacity-100 hover:text-accent p-1 bg-bg-dark rounded transition-opacity" title="Copy Column"><Copy size={10} /></button>
                            </div>
                          </th>
                          <th className="px-5 py-4 text-[11px] font-bold uppercase tracking-wider text-text-secondary border-b-2 border-border-theme text-right w-28">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-theme">
                        {coordinates.map((coord) => (
                          <tr key={coord.id} className="hover:bg-bg-dark/50 transition-colors">
                            <td className="px-5 py-3 font-mono text-[13px] text-text-secondary">{coord.id}</td>
                            <td className="px-5 py-3 font-mono text-[13px]">{coord.latitude}</td>
                            <td className="px-5 py-3 font-mono text-[13px]">{coord.longitude}</td>
                            <td className="px-5 py-3 font-mono text-[13px]">{coord.combined}</td>
                            <td className="px-5 py-3 text-right">
                              <button
                                onClick={() => handleCopy(coord.combined, `row-${coord.id}`)}
                                className={cn(
                                  "text-[10px] font-bold uppercase tracking-tighter px-2 py-1.5 rounded transition-all border border-border-theme",
                                  isCopying === `row-${coord.id}` 
                                    ? "bg-success-theme/10 text-success-theme border-success-theme/30" 
                                    : "text-accent hover:border-accent"
                                )}
                              >
                                {isCopying === `row-${coord.id}` ? 'COPIED' : 'COPY ROW'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Export Footer */}
                  <div className="px-5 py-4 bg-surface-light border-t border-border-theme flex gap-3">
                    <BadgeExport onClick={exportToCSV} label="CSV" />
                    <BadgeExport onClick={exportToTXT} label="TXT" />
                    <BadgeExport onClick={exportToExcel} label="EXCEL" />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex-1 flex flex-col items-center justify-center p-12 text-center"
                >
                  <div className="p-5 bg-surface-light rounded-full text-text-secondary/30 mb-4">
                    <Download size={48} />
                  </div>
                  <h3 className="text-lg font-bold mb-2">No coordinates extracted</h3>
                  <p className="text-sm text-text-secondary max-w-xs mx-auto">
                    Paste some KML, XML or coordinate data in the input panel to see results here.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>
      
      <footer className="px-8 py-4 border-t border-border-theme flex items-center justify-between pointer-events-none opacity-40">
        <span className="text-[10px] font-bold uppercase tracking-widest">&copy; {new Date().getFullYear()} KML EXTRACTOR SYSTEM</span>
        <span className="text-[10px] font-bold uppercase tracking-widest">STABLE v2.4.0</span>
      </footer>
    </div>
  );
}

function BadgeExport({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="text-[10px] font-extrabold uppercase tracking-widest px-3 py-1.5 rounded bg-bg-dark border border-border-theme text-text-secondary hover:text-accent hover:border-accent transition-all cursor-pointer"
    >
      EXPORT {label}
    </button>
  );
}

function QuickCopyButton({ onClick, label, active }: { onClick: () => void; label: string; active: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-3 py-1.5 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all border",
        active 
          ? "bg-success-theme/10 text-success-theme border-success-theme/40" 
          : "bg-surface-light text-text-primary border-border-theme hover:border-text-secondary"
      )}
    >
      <div className="flex items-center gap-2">
        {active ? <Check size={12} /> : <Copy size={12} />}
        {label}
      </div>
    </button>
  );
}
