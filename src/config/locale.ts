import shared from './locales/en.json';
import home from './content/home.json';
import about from './content/about.json';
import portfolio from './content/portfolio.json';
import resume from './content/resume.json';

const en = {
  ...shared,
  home,
  about,
  portfolio,
  resume: {
    heading: resume.heading,
    summary: resume.summary,
    summaryContent: resume.summaryContent,
    workExperience: resume.workExperience,
    education: resume.education,
    downloadCv: resume.downloadCv,
  },
};

const locales = { en };

export type LocaleCode = keyof typeof locales;
export type LocaleContent = typeof en;

const defaultLocale: LocaleCode =
  (process.env.NEXT_PUBLIC_LOCALE as LocaleCode) || 'en';

export function getLocale(locale?: LocaleCode): LocaleContent {
  const resolved = locale ?? defaultLocale;
  return locales[resolved] ?? locales.en;
}
