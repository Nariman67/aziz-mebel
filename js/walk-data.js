/* Прогулка по салону: места и точки на них.
   Кавычки и запятые не удаляйте.

   id      короткое имя места латиницей
   name    как место называется на сайте
   img     фото или панорама из папки img: "pano-vhod" = img/pano-vhod-800.webp и img/pano-vhod-1200.webp
           (для панорамы файл -480 это маленький кадр 4:3 для списка мест)
   loop    true = круговая панорама на 360°, её можно крутить без конца
   fov     сколько градусов охватывает панорама (для кнопки «Двигать телефоном»)
   look    куда смотреть сначала: [x, y] в процентах от левого верхнего угла фото
   spots   точки на фото, x и y в процентах:
           item  = какой товар открыть (id из catalog-data.js)
           to    = в какое место перейти
           label = своя подпись (если не указать, возьмётся название товара или места) */
window.AZIZ_WALK = {
  points: [
    { id: "vhod", name: "У входа", img: "pano-vhod", fov: 200, look: [62, 55], spots: [
      { x: 61.5, y: 80, item: "stol-keramo" },
      { x: 83.5, y: 51.5, item: "oreh-oval" },
      { x: 95.5, y: 58, item: "stol-oreh" },
      { x: 80, y: 25, item: "salon-1" },
      { x: 65.5, y: 55, to: "centr", label: "Вглубь зала" }
    ] },
    { id: "centr", name: "Середина зала", img: "pano-solnce", fov: 200, look: [60, 60], spots: [
      { x: 62, y: 80, item: "solnce" },
      { x: 14, y: 45, to: "vhod", label: "Назад, ко входу" },
      { x: 66, y: 47, to: "stoly", label: "К столам" }
    ] },
    { id: "stoly", name: "Столовые группы", img: "pano-stoly", fov: 320, look: [40, 60], spots: [
      { x: 47, y: 70, item: "oreh-kresla" },
      { x: 3.5, y: 57, item: "belyj-oval" },
      { x: 15, y: 50, item: "seryj-stol" },
      { x: 7, y: 82, item: "keramo-krug" },
      { x: 41, y: 50, to: "centr", label: "Назад, в середину зала" },
      { x: 88, y: 62, to: "dalnij", label: "В дальний зал" }
    ] },
    { id: "dalnij", name: "Дальний зал", img: "pano-zal", fov: 200, look: [55, 60], spots: [
      { x: 40, y: 80, item: "keramo-krug" },
      { x: 55.5, y: 64, item: "belyj-oval" },
      { x: 82, y: 70, item: "seryj-stol" },
      { x: 79.5, y: 11, item: "lyustra-kaskad" },
      { x: 8, y: 55, to: "vhod", label: "Ко входу" },
      { x: 62, y: 52, to: "stoly", label: "К столам" }
    ] }
  ]
};
