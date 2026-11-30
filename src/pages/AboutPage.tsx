import { useApp } from '../context/AppContext';
import { MediaImage } from '../components/MediaImage';

const FOUNDER_SKILLS = ['HTML', 'CSS', 'SCSS', 'JavaScript', 'PHP', 'React JS'];

export function AboutPage() {
  const { t } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
          {t.about.title}
        </h1>
        <p className="mt-3 text-base text-[#9AAEC3]">{t.about.subtitle}</p>
      </div>

      {/* Mission & Vision */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#10243D] border border-white/10 p-6 sm:p-8">
          <div className="text-xs font-mono-tabular text-[#67D9FF]">01.</div>
          <h2 className="mt-2 font-display text-xl font-bold text-white">
            {t.about.missionTitle}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#E8EEF5]/85 leading-relaxed">
            {t.about.missionText}
          </p>
        </div>

        <div className="rounded-2xl bg-[#10243D] border border-white/10 p-6 sm:p-8">
          <div className="text-xs font-mono-tabular text-[#67D9FF]">02.</div>
          <h2 className="mt-2 font-display text-xl font-bold text-white">
            {t.about.visionTitle}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#E8EEF5]/85 leading-relaxed">
            {t.about.visionText}
          </p>
        </div>
      </div>

      {/* Core Values */}
      <div className="mt-12">
        <h2 className="font-display text-2xl font-bold text-white">{t.about.valuesTitle}</h2>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-[#10243D]/70 border border-white/10 p-6">
            <h3 className="font-display text-lg font-bold text-white">{t.about.value1Title}</h3>
            <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed">{t.about.value1Desc}</p>
          </div>
          <div className="rounded-2xl bg-[#10243D]/70 border border-white/10 p-6">
            <h3 className="font-display text-lg font-bold text-white">{t.about.value2Title}</h3>
            <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed">{t.about.value2Desc}</p>
          </div>
          <div className="rounded-2xl bg-[#10243D]/70 border border-white/10 p-6">
            <h3 className="font-display text-lg font-bold text-white">{t.about.value3Title}</h3>
            <p className="mt-2 text-sm text-[#9AAEC3] leading-relaxed">{t.about.value3Desc}</p>
          </div>
        </div>
      </div>

      {/* Founder Profile */}
      <div className="mt-16 rounded-2xl bg-[#10243D] border border-white/15 p-6 sm:p-10">
        <div className="text-xs font-medium text-[#67D9FF] mb-6">
          {t.about.founderSectionTitle}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4">
            <div className="aspect-square max-w-[280px] rounded-2xl overflow-hidden border border-white/15 bg-[#071426]">
              <MediaImage
                src="/src/assets/images/founder_islomjon_portrait_1796059511976.jpg"
                alt="Ne'matov Islomjon — Founder and Web Developer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {t.about.founderName}
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#35C9FF]">{t.about.founderRole}</p>
            <p className="mt-4 text-sm sm:text-base text-[#E8EEF5]/90 leading-relaxed max-w-2xl">
              {t.about.founderBio}
            </p>

            <div className="mt-6 pt-5 border-t border-white/10">
              <div className="text-xs font-medium text-[#9AAEC3] mb-2">
                {t.about.skillsLabel}
              </div>
              <div className="text-sm font-mono-tabular text-white">
                {FOUNDER_SKILLS.join(' · ')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
