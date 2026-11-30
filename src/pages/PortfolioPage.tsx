import { useEffect, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pickLocalized } from '../translations';
import type { PortfolioProject } from '../types';
import { MediaImage } from '../components/MediaImage';

export function PortfolioPage() {
  const { t, lang, showToast } = useApp();
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);

  useEffect(() => {
    fetch('/api/portfolio')
      .then((r) => r.json())
      .then((rows) => setProjects(rows || []))
      .catch(() => showToast('Failed to load portfolio', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const categories = ['all', ...Array.from(new Set(projects.map((p) => p.category)))];
  const filtered =
    activeCategory === 'all'
      ? projects
      : projects.filter((p) => p.category === activeCategory);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
          {t.portfolio.title}
        </h1>
        <p className="mt-3 text-base text-[#9AAEC3]">{t.portfolio.subtitle}</p>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-8 flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeCategory === cat
                ? 'bg-[#35C9FF] text-[#071426]'
                : 'bg-[#10243D] text-[#E8EEF5] border border-white/10 hover:border-[#35C9FF]/40'
            }`}
          >
            {cat === 'all' ? t.portfolio.all : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-[#10243D]/60 border border-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-[#10243D] border border-white/10 p-12 text-center text-sm text-[#9AAEC3]">
          {t.portfolio.empty}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((project) => {
            const title = pickLocalized(project as unknown as Record<string, unknown>, 'title', lang);
            const desc = pickLocalized(
              project as unknown as Record<string, unknown>,
              'description',
              lang
            );
            let techs: string[] = [];
            try {
              techs = JSON.parse(project.technologies || '[]');
            } catch {
              techs = [];
            }

            return (
              <div
                key={project.id}
                className="rounded-2xl bg-[#10243D] border border-white/10 overflow-hidden flex flex-col hover:border-[#35C9FF]/45 transition-all"
              >
                <button
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  className="aspect-[4/3] bg-[#071426] overflow-hidden cursor-pointer text-left"
                >
                  <MediaImage
                    src={project.image_url}
                    alt={title}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-[#9AAEC3]">
                    {project.category} · {project.status}
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-white">{title}</h2>
                  <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed flex-1">{desc}</p>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#67D9FF] truncate">{techs.join(' · ')}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="text-white hover:text-[#35C9FF] font-semibold cursor-pointer"
                      >
                        {t.portfolio.details}
                      </button>
                      {project.live_url && (
                        <a
                          href={project.live_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#35C9FF] hover:text-[#67D9FF] font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox / Detail Preview Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[#10243D] border border-white/15 overflow-hidden shadow-2xl">
            <div className="aspect-[16/9] bg-[#071426] relative">
              <MediaImage
                src={selectedProject.image_url}
                alt={pickLocalized(
                  selectedProject as unknown as Record<string, unknown>,
                  'title',
                  lang
                )}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="absolute top-3 right-3 p-2 rounded-lg bg-[#071426]/85 text-white hover:text-[#35C9FF] cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="text-xs text-[#9AAEC3]">
                {selectedProject.category} · {selectedProject.status}
              </div>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                {pickLocalized(
                  selectedProject as unknown as Record<string, unknown>,
                  'title',
                  lang
                )}
              </h3>
              <p className="mt-3 text-sm text-[#E8EEF5]/90 leading-relaxed">
                {pickLocalized(
                  selectedProject as unknown as Record<string, unknown>,
                  'description',
                  lang
                )}
              </p>
              <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-[#67D9FF]">
                  <span className="text-[#9AAEC3] mr-2">{t.portfolio.technologies}:</span>
                  {(() => {
                    try {
                      return (JSON.parse(selectedProject.technologies || '[]') as string[]).join(' · ');
                    } catch {
                      return '';
                    }
                  })()}
                </div>
                {selectedProject.live_url && (
                  <a
                    href={selectedProject.live_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#35C9FF] text-[#071426] text-xs font-bold hover:bg-[#67D9FF]"
                  >
                    {t.portfolio.visitLive}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
