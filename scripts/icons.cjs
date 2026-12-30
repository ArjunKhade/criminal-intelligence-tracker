const fs = require('node:fs'),
  nodes = require('lucide-static/icon-nodes.json');
const names =
  'eye eye-off moon sun shield-check shield-user shield-half shield-ellipsis fingerprint scan-face scan-line badge-check badge id-card key-round lock-keyhole lock-keyhole-open user-round users-round user-round-search user-round-check user-round-cog user-round-pen user-round-plus contact file-search file-check-2 chevron-right chevron-down chevron-left chevrons-left menu bell clock-3 languages log-out layout-dashboard map map-pin map-pin-plus map-pinned network chart-no-axes-combined chart-column chart-pie radar scan search crosshair locate-fixed clipboard-check clipboard-list folder-open folder-lock settings-2 sliders-horizontal columns-3 book-open folder-kanban list-checks scroll-text circle-check circle-alert triangle-alert shield-alert siren radio activity navigation route timer arrow-right arrow-left arrow-up-right arrow-down download plus x pencil link link-2-off trash-2 circle-dot target focus expand maximize minimize play pause square layers list-filter list filter file-text file-down file-up upload check check-check check-circle archive database scale gavel briefcase-business building-2 badge-alert siren circle-user-round landmark globe refresh-cw zoom-in zoom-out bookmark bookmark-check star sparkles calendar-days command corner-down-left move-up-right step-back step-forward circle-play list-restart radio-tower monitor smartphone hash ellipse'.split(
    ' ',
  );
const aliases = {
  'link-2-off': 'link-horizontal-off',
  'shield-alert': 'shield-exclamation-point',
  'triangle-alert': 'triangle-exclamation-point',
  'building-2': 'building-complex',
  'trash-2': 'trash',
  'circle-alert': 'circle-exclamation-point',
  'badge-alert': 'badge-exclamation-point',
  'file-check-2': 'file-check',
  'check-circle': 'circle-check',
  filter: 'funnel',
  fingerprint: 'fingerprint-pattern',
};
for (const [id, source] of Object.entries(aliases)) nodes[id] = nodes[source];
for (const name of names) if (!nodes[name]) throw new Error('Unknown icon ' + name);
fs.writeFileSync(
  'public/icons.svg',
  '<svg xmlns="http://www.w3.org/2000/svg">' +
    [...new Set(names)]

      .map(
        (n) =>
          '<symbol id="' +
          n +
          '" viewBox="0 0 24 24">' +
          nodes[n]
            .map(
              ([tag, attrs]) =>
                '<' +
                tag +
                ' ' +
                Object.entries(attrs)
                  .map(([k, v]) => k + '="' + v + '"')
                  .join(' ') +
                '/>',
            )
            .join('') +
          '</symbol>',
      )
      .join('') +
    '</svg>',
);
