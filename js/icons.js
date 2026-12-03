/* 線画アイコンセット（単一ストローク、viewBox 0 0 24 24 で統一） */

function svgIcon(innerPaths) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    innerPaths +
    "</svg>"
  );
}

/* ナビゲーション用アイコン */
const NAV_ICONS = {
  notes: svgIcon(
    '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/>' +
    '<path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>' +
    '<path d="M13.2 8h3.8M13.2 11h3.8M7 8h2.2M7 11h2.2"/>'
  ),
  quiz: svgIcon(
    '<path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2"/>' +
    '<rect x="7.4" y="7.4" width="9.2" height="9.2" rx="1.2"/>' +
    '<path d="M10.2 12h3.6M12 10.2v3.6"/>'
  ),
  review: svgIcon(
    '<path d="M4.5 12a7.5 7.5 0 0 1 12.8-5.3M19.5 12a7.5 7.5 0 0 1-12.8 5.3"/>' +
    '<path d="M17.8 3.5v3.6h-3.6M6.2 20.5v-3.6h3.6"/>'
  ),
  dashboard: svgIcon(
    '<path d="M4.5 20V11M11.5 20V4.5M18.5 20v-6.5"/>' +
    '<path d="M4.5 20h14.5"/>'
  ),
};

/* 出題分野用アイコン（土壌科学の実物をもとにした線画） */
const CATEGORY_ICONS = {
  /* 土壌の成り立ちと種類: 土壌断面の層構造 */
  keisei: svgIcon(
    '<rect x="4.5" y="3.5" width="15" height="17" rx="1"/>' +
    '<path d="M4.5 9h15M4.5 13.3h15M4.5 17.6h15"/>'
  ),
  /* 土壌の物理性: 三相（固相・液相・気相）を水滴と気泡で表現 */
  butsuri: svgIcon(
    '<path d="M11.5 3.8c2.6 3.4 4.3 5.9 4.3 8.3a4.3 4.3 0 0 1-8.6 0c0-2.4 1.7-4.9 4.3-8.3z"/>' +
    '<circle cx="17.8" cy="6.6" r="1.4"/>'
  ),
  /* 土壌の化学性: フラスコ（pH・CEC分析） */
  kagaku: svgIcon(
    '<path d="M10 3.5h4M10.4 3.5v6.2L6 17.3a1.8 1.8 0 0 0 1.6 2.7h8.8a1.8 1.8 0 0 0 1.6-2.7l-4.4-7.6V3.5"/>' +
    '<path d="M8.3 15.3h7.4"/>'
  ),
  /* 土壌の生物性: 微生物のネットワーク */
  seibutsu: svgIcon(
    '<circle cx="7" cy="8.2" r="1.6"/><circle cx="16.4" cy="7" r="1.4"/>' +
    '<circle cx="11.6" cy="14.2" r="1.8"/><circle cx="17.6" cy="16.5" r="1.3"/>' +
    '<path d="M8.2 9.4l2.6 3.3M14.9 8.1l-2.4 4.2M13.2 15.4l3 1"/>'
  ),
  /* 肥料と施肥: 双葉の苗 */
  hiryo: svgIcon(
    '<path d="M12 20.5V11.8"/>' +
    '<path d="M12 11.8c0-3.1-2.2-5.3-5.4-5.3 0 3.1 2.3 5.3 5.4 5.3z"/>' +
    '<path d="M12 11.8c0-3.1 2.2-5.3 5.4-5.3 0 3.1-2.3 5.3-5.4 5.3z"/>'
  ),
  /* 土壌診断と改良: サンプルを調べる拡大鏡 */
  shindan: svgIcon(
    '<rect x="3.6" y="3.6" width="7.4" height="7.4" rx="1"/>' +
    '<path d="M3.6 6.9h7.4"/>' +
    '<circle cx="15.6" cy="15.6" r="4.2"/><path d="M18.8 18.8l2.6 2.6"/>'
  ),
  /* 作物生育と障害: 斑点のある葉 */
  seiiku: svgIcon(
    '<path d="M12 20.3c-5-1-8.2-5-8.2-10.1 5 0 8.2 3 8.2 8.1z"/>' +
    '<path d="M12 20.3c5-1 8.2-5 8.2-10.1-5 0-8.2 3-8.2 8.1z"/>' +
    '<circle cx="12" cy="13.6" r="1.1"/>'
  ),
  /* 環境保全型農業: 循環する輪 */
  hozen: svgIcon(
    '<path d="M12 5.3a6.8 6.8 0 0 1 6 3.7"/>' +
    '<path d="M12 18.7a6.8 6.8 0 0 1-6-3.7"/>' +
    '<path d="M16.8 6.3l1.3 2.9-3.2.4"/>' +
    '<path d="M7.2 17.7l-1.3-2.9 3.2-.4"/>' +
    '<path d="M12 9.6l-2 4.9h4z"/>'
  ),
};
