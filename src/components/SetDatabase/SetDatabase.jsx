import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, X, Database } from 'lucide-react';
import './SetDatabase.css';

const PAGE_SIZE = 24;
const formatNumber = value => Number(value || 0).toLocaleString('en-US');

export default function SetDatabase({ sets, themes }) {
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('all');
  const [theme, setTheme] = useState('all');
  const [sort, setSort] = useState('year-desc');
  const [page, setPage] = useState(1);
  const themeNames = useMemo(() => new Map(themes.map(item => [Number(item.id), item.name])), [themes]);
  const normalizeThemeName = value => String(value || '').trim().toLocaleLowerCase('en').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  const themeKeysById = useMemo(() => new Map(themes.map(item => [String(item.id), normalizeThemeName(item.name)])), [themes]);
  const years = useMemo(() => [...new Set(sets.map(item => Number(item.year)).filter(Number.isFinite))].sort((a,b) => b-a), [sets]);
  const themeOptions = useMemo(() => {
    const unique = new Map();
    themes.forEach(item => {
      const key = normalizeThemeName(item.name);
      if (key && !unique.has(key)) unique.set(key, { key, name: item.name.trim() });
    });
    return [...unique.values()].sort((a,b) => a.name.localeCompare(b.name, 'en'));
  }, [themes]);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('en');
    const result = sets.filter(item => {
      const matchesYear = year === 'all' || Number(item.year) === Number(year);
      const matchesTheme = theme === 'all' || themeKeysById.get(String(item.theme_id)) === theme;
      const matchesQuery = !term || `${item.name || ''} ${item.set_num || ''}`.toLocaleLowerCase('en').includes(term);
      return matchesYear && matchesTheme && matchesQuery;
    });
    result.sort((a,b) => {
      if (sort === 'year-asc') return a.year - b.year || String(a.name).localeCompare(String(b.name), 'en');
      if (sort === 'name-asc') return String(a.name).localeCompare(String(b.name), 'en');
      if (sort === 'parts-desc') return (Number(b.num_parts)||0) - (Number(a.num_parts)||0);
      return b.year - a.year || String(a.name).localeCompare(String(b.name), 'en');
    });
    return result;
  }, [sets, query, year, theme, sort, themeKeysById]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const reset = () => { setQuery(''); setYear('all'); setTheme('all'); setSort('year-desc'); setPage(1); };
  const change = setter => value => { setter(value); setPage(1); };

  return <div className="set-database">
    <div className="database-filters">
      <label className="database-search"><Search size={16}/><input value={query} onChange={e=>change(setQuery)(e.target.value)} placeholder="Search for a set or set number…" aria-label="Search for a set or set number"/>{query && <button type="button" onClick={()=>change(setQuery)('')} aria-label="Clear search"><X size={14}/></button>}</label>
      <label className="database-select"><span>YEAR</span><select value={year} onChange={e=>change(setYear)(e.target.value)}><option value="all">All</option>{years.map(value=><option key={value} value={value}>{value}</option>)}</select></label>
      <label className="database-select theme-select"><span>THEME</span><select value={theme} onChange={e=>change(setTheme)(e.target.value)}><option value="all">All themes</option>{themeOptions.map(item=><option key={item.key} value={item.key}>{item.name}</option>)}</select></label>
      <label className="database-select sort-select"><span>SORT BY</span><select value={sort} onChange={e=>change(setSort)(e.target.value)}><option value="year-desc">Newest</option><option value="year-asc">Oldest</option><option value="name-asc">Name A–Z</option><option value="parts-desc">Piece count</option></select></label>
      <button className="database-reset" type="button" onClick={reset}><SlidersHorizontal size={14}/> Reset</button>
    </div>
    <div className="database-summary"><span><Database size={14}/> <strong>{formatNumber(filtered.length)}</strong> sets found</span><span>{filtered.length ? `Showing ${(currentPage-1)*PAGE_SIZE+1}–${Math.min(currentPage*PAGE_SIZE,filtered.length)}` : 'No results'}</span></div>
    {visible.length ? <div className="set-grid">{visible.map(item=><article className="set-card" key={item.set_num}>
      <div className="set-image-wrap">{item.img_url ? <img src={item.img_url} alt={item.name} loading="lazy" onError={e=>{e.currentTarget.style.display='none';e.currentTarget.nextSibling.style.display='grid';}}/> : null}<div className="set-image-fallback" style={{display:item.img_url?'none':'grid'}}><Database size={25}/><span>Image unavailable</span></div><span className="set-year">{item.year}</span></div>
      <div className="set-card-copy"><span className="set-theme">{themeNames.get(Number(item.theme_id)) || 'Other'}</span><h4 title={item.name}>{item.name}</h4><div className="set-meta"><span>{item.set_num}</span><strong>{formatNumber(item.num_parts)} pieces</strong></div></div>
    </article>)}</div> : <div className="database-empty"><Search size={25}/><strong>No sets match these filters.</strong><span>Try another year, theme, or search term.</span><button type="button" onClick={reset}>Clear filters</button></div>}
    {totalPages > 1 && <div className="database-pagination"><button type="button" disabled={currentPage===1} onClick={()=>setPage(p=>Math.max(1,p-1))}><ChevronLeft size={16}/> Previous</button><span>Page <strong>{currentPage}</strong> of {totalPages}</span><button type="button" disabled={currentPage===totalPages} onClick={()=>setPage(p=>Math.min(totalPages,p+1))}>Next <ChevronRight size={16}/></button></div>}
  </div>;
}
