import React from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, Globe, Mail, Phone } from 'lucide-react';

const SECTION_KEYS = [
  'collection',
  'usage',
  'legalBasis',
  'sharing',
  'retention',
  'rights',
  'cookies',
  'security',
  'children',
  'international',
  'hipaa',
  'ccpa',
  'changes',
];

const flattenValues = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(flattenValues);
  if (value && typeof value === 'object') return Object.values(value).flatMap(flattenValues);
  return [];
};

const PrivacyPolicy: React.FC = () => {
  const { t, i18n } = useTranslation('privacy');

  const sections = SECTION_KEYS.map((key) => {
    const raw = t(`sections.${key}`, { returnObjects: true }) as Record<string, unknown> | string;
    if (!raw || typeof raw !== 'object') return { key, title: String(raw ?? key), paragraphs: [] };
    const { title, ...rest } = raw;
    return { key, title: String(title ?? key), paragraphs: flattenValues(rest) };
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <Shield className="h-12 w-12 text-teal-600 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-gray-900 mb-4">{t('meta.title')}</h1>
        <p className="text-sm text-gray-500 mt-2">
          {t('ui.lastUpdated', { date: t('meta.lastUpdated') })}
        </p>
      </div>

      {!i18n.language.startsWith('en') && (
        <div className="flex items-start gap-3 bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8">
          <Globe className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-800">{t('translationNotice')}</p>
        </div>
      )}

      <div className="max-w-none text-gray-700 leading-relaxed">
        <p className="mb-8">{t('introduction')}</p>

        {sections.map((section) => (
          <section key={section.key} id={section.key} className="mb-8 scroll-mt-24">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">{section.title}</h2>
            {section.paragraphs.map((paragraph, idx) => (
              <p key={idx} className="mb-3">{paragraph}</p>
            ))}
          </section>
        ))}

        <section id="contact" className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('sections.contact.title')}</h2>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-600 flex-shrink-0" />
              <a href="mailto:privacy@atelierlasik.com" dir="ltr" className="text-teal-600 hover:text-teal-700">
                {t('sections.contact.privacyOfficer')}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-600 flex-shrink-0" />
              <a href="mailto:dpo@atelierlasik.com" dir="ltr" className="text-teal-600 hover:text-teal-700">
                {t('sections.contact.dpo')}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-teal-600 flex-shrink-0" />
              <a href="tel:+18449548686" dir="ltr" className="text-teal-600 hover:text-teal-700">
                (844) 954-8686
              </a>
            </div>
            <p className="text-sm text-gray-600">{t('sections.contact.hhs')}</p>
          </div>
        </section>

        <p className="mt-6 font-medium text-gray-900">{t('agreement')}</p>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
