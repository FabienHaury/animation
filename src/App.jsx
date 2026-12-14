
import { useEffect, useMemo, useState } from 'react';
import Papa from 'papaparse';
import * as d3 from 'd3';
import { Blocks, BrickWall, CalendarDays, ChartNoAxesCombined, Layers3, Palette, Sparkles, Boxes, ChevronDown } from 'lucide-react';
import MetricCard from './components/MetricCard/MetricCard';
import YearChart from './components/YearChart/YearChart';
import ThemeChart from './components/ThemeChart/ThemeChart';
import ColorChart from './components/ColorChart/ColorChart';
import SetDatabase from './components/SetDatabase/SetDatabase';
import './App.css';

const loadCsv = async (file) => {
    const response = await fetch(`${import.meta.env.BASE_URL}data/${file}.csv`);
    if (!response.ok) throw new Error(`Failed to load ${file}.csv`);

    const text = await response.text();

    return Papa.parse(text, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true
    }).data;
};

export default function App() {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [range, setRange] = useState('all');
    const [drilledTheme, setDrilledTheme] = useState(null);

    useEffect(() => {
        let active = true;

        Promise.all([
            loadCsv('sets'),
            loadCsv('themes'),
            loadCsv('colors'),
            fetch(`${import.meta.env.BASE_URL}data/color_usage_by_period.json`).then(r => {
                if (!r.ok) throw new Error('Failed to load color statistics');
                return r.json();
            })
        ])
            .then(([sets, themes, colors, colorUsageByPeriod]) => {
                if (!active) return;

                const cleanSets = sets.filter(s => s.year !== 2027);
                const themeMap = new Map(themes.map(t => [t.id, t.name]));

                const yearCounts = d3.rollup(
                    cleanSets.filter(s => Number.isFinite(s.year)),
                    v => v.length,
                    s => s.year
                );

                const themeCounts = d3.rollup(
                    cleanSets,
                    v => v.length,
                    s => themeMap.get(s.theme_id) || 'Other'
                );

                const partCounts = d3.rollup(
                    cleanSets,
                    v => d3.sum(v, s => Number(s.num_parts) || 0),
                    s => themeMap.get(s.theme_id) || 'Other'
                );

                setData({
                    sets: cleanSets,
                    colors,
                    colorUsageByPeriod,
                    themes,
                    themeNames: themeMap,
                    yearCounts: Array.from(
                        yearCounts,
                        ([year, count]) => ({
                            year: Number(year),
                            count
                        })
                    ).sort((a, b) => a.year - b.year),
                    themeCounts: Array.from(
                        themeCounts,
                        ([name, count]) => ({ name, count })
                    ).sort((a, b) => b.count - a.count),
                    partCounts: Array.from(
                        partCounts,
                        ([name, count]) => ({ name, count })
                    ).sort((a, b) => b.count - a.count),
                });
            })
            .catch(e => {
                if (active) setError(e.message);
            });

        return () => {
            active = false;
        };
    }, []);

    const filtered = useMemo(() => {
        if (!data) return null;

        const inPeriod = (year) => {
            if (range === 'all') return true;
            if (year === null || year === undefined || year === '') return false;
            if (!Number.isFinite(Number(year))) return false;

            const y = Number(year);

            if (range === 'before-1980') return y < 1980;
            if (range === '1980-1999') return y >= 1980 && y <= 1999;
            if (range === '2000-2009') return y >= 2000 && y <= 2009;
            if (range === '2010-2019') return y >= 2010 && y <= 2019;
            if (range === '2020-plus') return y >= 2020 && y !== 2027;

            return true;
        };

        const sets = data.sets.filter(s => inPeriod(s.year));

        const themeMap = d3.rollup(
            sets,
            v => v.length,
            s => s.theme_id
        );

        const topThemes = Array.from(
            themeMap,
            ([id, count]) => ({
                id: String(id),
                name: data.themeNames.get(Number(id)) || `Theme ${id}`,
                count
            })
        ).sort((a, b) => b.count - a.count);

        const years = d3.rollup(
            sets.filter(s => Number.isFinite(s.year)),
            v => v.length,
            s => s.year
        );

        const partMap = d3.rollup(
            sets,
            v => d3.sum(v, s => Number(s.num_parts) || 0),
            s => data.themeNames.get(s.theme_id) || 'Other'
        );

        const colorUsage = data.colorUsageByPeriod[range] || data.colorUsageByPeriod.all;

        return {
            ...data,
            sets,
            colorUsage,
            yearCounts: Array.from(
                years,
                ([year, count]) => ({
                    year: Number(year),
                    count
                })
            ).sort((a, b) => a.year - b.year),
            themeCounts: topThemes,
            partCounts: Array.from(
                partMap,
                ([name, count]) => ({ name, count })
            ).sort((a, b) => b.count - a.count)
        };
    }, [data, range]);

    if (!data && !error) {
        return (
            <main className="loading-screen">
                <div className="loading-brick">
                    <Blocks size={30} />
                </div>
                <strong>Putting the bricks together…</strong>
                <span>Loading LEGO data</span>
            </main>
        );
    }

    if (error) {
        return (
            <main className="loading-screen">
                <strong>Oops, a brick is missing.</strong>
                <span>{error}</span>
            </main>
        );
    }

    const totalSets = filtered.sets.length;
    const years = filtered.yearCounts;
    const first = years[0]?.year ?? 0;
    const last = years.at(-1)?.year ?? 0;

    return (
        <main className="app-shell">
            <header className="topbar">
                <a className="brand" href="#top">
                    <span>
                        BRICK<span className="brand-light">LAB</span>
                        <small>LEGO DATA MOTION</small>
                    </span>
                </a>

                <nav>
                    <a className="nav-active" href="#overview">Overview</a>
                    <a href="#evolution">Timeline</a>
                    <a href="#exploration">Explore</a>
                    <a href="#database">Set database</a>
                </nav>

                <a
                    className="topbar-right rebrickable-link rebrickable-logo-link"
                    href="https://rebrickable.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Visit the Rebrickable website"
                >
                    <img
                        src={`${import.meta.env.BASE_URL}rebrickbale_logo.png`}
                        alt="Rebrickable"
                    />
                </a>
            </header>

            <section className="hero" id="top">
                <div className="hero-copy">
                    <div className="eyebrow">
                        <Sparkles size={14} /> THE LEGO UNIVERSE, THROUGH DATA
                    </div>
                    <h1>
                        Decades of LEGO.<br />
                        <span>Endless stories.</span>
                    </h1>
                    <p>
                        Explore the evolution of LEGO sets, discover iconic themes,
                        and uncover the colours that make up the LEGO universe.
                    </p>
                </div>

                <div className="hero-art" aria-hidden="true">
                    <div className="brick brick-red"><i /><i /><i /><i /></div>
                    <div className="brick brick-yellow"><i /><i /><i /></div>
                    <div className="brick brick-blue"><i /><i /></div>
                    <div className="brick brick-green"><i /><i /><i /></div>
                    <div className="brick brick-white"><i /><i /></div>
                    <div className="hero-sticker">BUILD<br />YOUR<br />INSIGHT!</div>
                </div>
            </section>

            <section className="dashboard-section" id="overview">
                <div className="section-heading">
                    <div>
                        <div className="eyebrow">YOUR COLLECTION, IN NUMBERS</div>
                        <h2>The LEGO overview</h2>
                        <p>A snapshot of the database.</p>
                    </div>

                    <label className="filter-label">
                        TIME PERIOD
                        <span className="select-wrap">
                            <select
                                value={range}
                                onChange={e => setRange(e.target.value)}
                            >
                                <option value="all">All years</option>
                                <option value="before-1980">Before 1980</option>
                                <option value="1980-1999">1980–1999</option>
                                <option value="2000-2009">2000–2009</option>
                                <option value="2010-2019">2010–2019</option>
                                <option value="2020-plus">2020 and later</option>
                            </select>
                            <ChevronDown size={14} />
                        </span>
                    </label>
                </div>

                <div className="metrics-grid">
                    <MetricCard label="Sets LEGO" value={totalSets} note="Sets in the selected period" icon={Boxes} />
                    <MetricCard label="Years covered" value={last - first + 1} note={`${first} — ${last}`} icon={CalendarDays} tone="yellow" />
                    <MetricCard label="Colours listed" value={data.colors.length} note="Colours in the catalogue" icon={Palette} tone="blue" />
                    <MetricCard label="Themes represented" value={filtered.themeCounts.length} note="Themes and subthemes" icon={Layers3} tone="green" />
                </div>
            </section>

            <section className="charts-section" id="evolution">
                <div className="section-heading compact">
                    <div>
                        <div className="eyebrow">THROUGH THE YEARS</div>
                        <h2>The LEGO journey</h2>
                        <p>Travel back in time and watch the collection take shape, year by year.</p>
                    </div>
                </div>

                <article className="panel year-panel">
                    <div className="panel-heading">
                        <div>
                            <h3>Sets released per year</h3>
                            <span>An animated timeline · 1950 to today</span>
                        </div>
                    </div>
                    <div className="year-chart-wrap">
                        <YearChart data={filtered.yearCounts} />
                    </div>
                </article>
            </section>

            <section className="explore-section" id="exploration">
                <div className="section-heading compact">
                    <div>
                        <div className="eyebrow">A CLOSER LOOK AT THE COLLECTION</div>
                        <h2>Every brick tells a story</h2>
                        <p>Themes, colours and the building blocks of the LEGO universe.</p>
                    </div>
                </div>

                <div className="explore-grid">
                    <article className="panel">
                        <div className="panel-heading">
                            <div>
                                <h3>{drilledTheme ? `${drilledTheme} sets` : "Top LEGO themes"}</h3>
                                <span>
                                    {drilledTheme
                                        ? "Top 8 · Sets ranked by piece count"
                                        : "Top 8 · Number of sets · Click a bar to explore"}
                                </span>
                            </div>
                        </div>
                        <div className="theme-chart-wrap">
                            <ThemeChart
                                data={filtered.themeCounts}
                                sets={filtered.sets}
                                themeNames={data.themeNames}
                                onDrillChange={setDrilledTheme}
                            />
                        </div>
                    </article>

                    <article className="panel">
                        <div className="panel-heading">
                            <div>
                                <h3>The LEGO colour palette</h3>
                                <span>Top 12 · Pieces by colour · selected period</span>
                            </div>
                        </div>
                        <div className="color-chart-wrap">
                            <ColorChart data={data.colors} usage={filtered.colorUsage} />
                        </div>
                    </article>
                </div>
            </section>

            <section className="database-section" id="database">
                <div className="section-heading compact">
                    <div>
                        <div className="eyebrow">THE COMPLETE CATALOGUE</div>
                        <h2>The LEGO set database</h2>
                        <p>Browse LEGO sets and find them by year, theme, name, or set number.</p>
                    </div>
                </div>

                <article className="panel database-panel">
                    <SetDatabase sets={data.sets} themes={data.themes} />
                </article>
            </section>

            <footer>
                <div className="footer-brand">
                    <Blocks size={18} /> BRICKLAB
                </div>
                <span className="footer-credit">
                    Fabien Haury 2026 for{' '}
                    <a
                        href="https://www.react-graph-gallery.com/react-d3-dataviz-course"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        react-d3-dataviz-course
                    </a>
                </span>
                <a className="footer-top-link" href="#top">Back to top ↑</a>
            </footer>
        </main>
    );
}
