import shared from '../locales/en.json';
import home from '../content/home.json';
import about from '../content/about.json';
import portfolio from '../content/portfolio.json';
import resume from '../content/resume.json';

const expectedEn = {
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

describe('getLocale', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_LOCALE;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns the default English locale', () => {
    const { getLocale } = require('../locale');
    expect(getLocale()).toEqual(expectedEn);
  });

  it('returns the requested locale when provided', () => {
    const { getLocale } = require('../locale');
    expect(getLocale('en')).toEqual(expectedEn);
  });

  it('falls back to English for an unknown locale code', () => {
    const { getLocale } = require('../locale');
    expect(getLocale('fr')).toEqual(expectedEn);
  });

  it('uses NEXT_PUBLIC_LOCALE when set', () => {
    process.env.NEXT_PUBLIC_LOCALE = 'en';
    const { getLocale } = require('../locale');
    expect(getLocale()).toEqual(expectedEn);
  });
});
