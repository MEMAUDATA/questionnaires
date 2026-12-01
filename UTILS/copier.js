/*!
 * copier.js — copie des résultats d'un questionnaire dans le presse-papiers
 * Author: Nicolas Vannson <hello@memau.eu> — License: EUPL-1.2
 *
 * Usage (dans la page) :
 *   <script src="../UTILS/copier.js"></script>
 *   <button type="button" id="copyButton" data-copier
 *           onclick="copierResultats(collectSSQ5(), this)"></button>
 *
 * Le bouton reçoit automatiquement l'icône et le libellé « Copier »
 * (data-label="…" pour changer le libellé). Aucun CSS spécifique : le bouton
 * garde le style des autres boutons de la page.
 *
 * `data` : { questionnaire, subject, score, items[], itemLabels[], sousScores? }
 *   - items : valeurs numériques, null/undefined = non applicable (« NA »)
 *   - score : absent (undefined) ou scoreLabel === null → pas de ligne « Score » (questionnaire sans score total)
 *   - extra (optionnel) : { 'Libellé': texte, ... } lignes ajoutées après les sous-scores (texte non modifié)
 *   - subscores (optionnel, alias sousScores) : { 'Libellé': valeur, ... }
 *
 * `opts` :
 *   - layout  : 'vertical' (défaut, une ligne par item) | 'horizontal' (une seule ligne)
 *   - decimal : séparateur décimal du collage (défaut ',' pour Excel/Sheets FR)
 *
 * Le texte copié est tabulé : il se colle en colonnes dans Excel/Sheets et reste
 * lisible tel quel dans un fichier texte (dossier patient). La date du jour est incluse.
 */

const COPIER_ICONE_COPIE =
  '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>' +
  '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>';
const COPIER_ICONE_OK = '<polyline points="20 6 9 17 4 12"></polyline>';

function copierFormater(data, opts) {
  const { layout = 'vertical', decimal = ',' } = opts || {};
  const nombre = v => String(v).replace('.', decimal);
  const val = v => (v === null || v === undefined ? 'NA' : nombre(v));
  const fmt = typeof ssqFmt === 'function' ? ssqFmt : String;
  const score = data.score === null || data.score === undefined ? 'NA' : nombre(fmt(data.score));

  const items = data.items || [];
  const labels = items.map((_, i) => (data.itemLabels && data.itemLabels[i]) || `Question ${i + 1}`);
  const sous = Object.entries(data.subscores || data.sousScores || {}).map(([k, v]) => [k, val(v)]);
  const extra = Object.entries(data.extra || {}).map(([k, v]) => [k, v === null || v === undefined ? 'NA' : String(v)]);

  const lignes = [
    ['Questionnaire', data.questionnaire || ''],
    ['Sujet', data.subject || ''],
    ['Date', new Date().toLocaleDateString('fr-FR')],
    ...(data.scoreLabel === null || data.score === undefined ? [] : [['Score', score]]),
    ...sous,
    ...extra,
    ...items.map((v, i) => [labels[i], val(v)])
  ];

  if (layout === 'horizontal') {
    return lignes.map(l => l[0]).join('\t') + '\n' + lignes.map(l => l[1]).join('\t');
  }
  return lignes.map(l => l.join('\t')).join('\n');
}

function copierPreparerBouton(b) {
  if (!b || b.querySelector('svg')) return;
  const label = b.dataset.label || 'Copier';
  b.dataset.label = label;
  b.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' +
    'style="width:1em;height:1em;vertical-align:-0.125em;margin-right:0.4em">' +
    COPIER_ICONE_COPIE + '</svg><span>' + label + '</span>';
}

function copierFeedback(b, ok) {
  if (!b) return;
  copierPreparerBouton(b);
  const svg = b.querySelector('svg');
  const span = b.querySelector('span');
  svg.innerHTML = ok ? COPIER_ICONE_OK : COPIER_ICONE_COPIE;
  span.textContent = ok ? 'Copié !' : 'Échec de la copie';
  clearTimeout(b._copierTimer);
  b._copierTimer = setTimeout(() => {
    svg.innerHTML = COPIER_ICONE_COPIE;
    span.textContent = b.dataset.label;
  }, 2000);
}

async function copierResultats(data, bouton, opts) {
  const texte = copierFormater(data, opts);
  let ok = false;
  try {
    await navigator.clipboard.writeText(texte);
    ok = true;
  } catch (e) {
    // Repli (contexte non sécurisé, ex. file://)
    const ta = document.createElement('textarea');
    ta.value = texte;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    document.body.removeChild(ta);
  }
  copierFeedback(bouton, ok);
  return ok;
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-copier]').forEach(copierPreparerBouton);
  });
}
