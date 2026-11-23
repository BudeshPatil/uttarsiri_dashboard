const REVIEW_MARKER = '__i18n_reviewed';

export function getDisplayAliases(aliases = []) {
  return (aliases || []).filter((alias) => alias !== REVIEW_MARKER);
}

export function isTranslationReviewed(aliases = []) {
  return (aliases || []).includes(REVIEW_MARKER);
}

export function withReviewMarker(aliases = [], reviewed = true) {
  const cleaned = getDisplayAliases(aliases);
  return reviewed ? [...cleaned, REVIEW_MARKER] : cleaned;
}

export function getTranslationCompletion(product) {
  const fields = [
    product?.name_en,
    product?.name_kn,
    product?.name_hi,
    product?.description_en,
    product?.description_kn,
    product?.description_hi,
  ];
  const filled = fields.filter((value) => String(value || '').trim()).length;
  const percent = Math.round((filled / fields.length) * 100);
  const reviewed = isTranslationReviewed(product?.search_aliases);

  let status = 'incomplete';
  if (percent === 100 && reviewed) status = 'reviewed';
  else if (percent === 100) status = 'complete';
  else if (percent >= 50) status = 'partial';

  return { filled, total: fields.length, percent, status, reviewed };
}

export default {
  getDisplayAliases,
  isTranslationReviewed,
  withReviewMarker,
  getTranslationCompletion,
};
