/* Прогулка по салону: этажи, места и точки на них.
   Кавычки и запятые не удаляйте.

   floors  этажи: id, название и короткое название для надписи на фото (места в списке под фото собираются по этажам)
   id      короткое имя места латиницей
   floor   на каком этаже место (id из floors)
   name    как место называется на сайте
   img     панорама из папки img: "pano-v-vhod" = img/pano-v-vhod-800.webp и img/pano-v-vhod-1200.webp
           (файл -480 это маленький кадр 4:3 для списка мест)
   fov     сколько градусов охватывает панорама (для кнопки «Двигать телефоном»)
   look    куда смотреть сначала: [x, y] в процентах от левого верхнего угла фото
   spots   точки на фото, x и y в процентах:
           item  = какой товар открыть (id из catalog-data.js)
           to    = в какое место перейти
           label = своя подпись (если не указать, возьмётся название товара или места) */
window.AZIZ_WALK = {
  start: "vhod",
  floors: [
    { id: "up", name: "Верхний этаж, вход с улицы", short: "Верхний этаж" },
    { id: "down", name: "Нижний этаж" }
  ],
  points: [
    /* ---------- верхний этаж ---------- */
    { id: "vhod", floor: "up", name: "Вход", img: "pano-v-vhod", fov: 213, look: [60, 52], spots: [
      { x: 22.5, y: 24, item: "lyustra-vodopad" },
      { x: 63, y: 72, item: "stol-keramo" },
      { x: 63, y: 38, to: "centr", label: "Вглубь зала" }
    ] },
    { id: "centr", floor: "up", name: "Центр зала", img: "pano-v-centr", fov: 218, look: [58, 56], spots: [
      { x: 62, y: 70, item: "stol-oniks" },
      { x: 13, y: 75, item: "stol-keramo" },
      { x: 79, y: 53, item: "stol-oreh" },
      { x: 93, y: 51, item: "stol-bezh-krug" },
      { x: 6, y: 45, to: "vhod", label: "Ко входу" },
      { x: 52, y: 45, to: "onyx", label: "К стойке менеджера" },
      { x: 71, y: 42, to: "kuhnya", label: "К кухням" }
    ] },
    { id: "onyx", floor: "up", name: "У стойки менеджера", img: "pano-v-onyx", fov: 185, look: [32, 56], spots: [
      { x: 30, y: 63, item: "stol-oniks" },
      { x: 15, y: 54, item: "stol-oreh" },
      { x: 9, y: 42, to: "kuhnya", label: "К кухням" },
      { x: 88, y: 40, to: "dal", label: "В дальний зал" }
    ] },
    { id: "kuhnya", floor: "up", name: "У кухонь", img: "pano-v-kuhnya", fov: 211, look: [34, 56], spots: [
      { x: 10, y: 53, item: "keramo-77" },
      { x: 16, y: 34, item: "oreh" },
      { x: 85, y: 58, item: "solnce" },
      { x: 8, y: 7, item: "lyustra-shary" },
      { x: 74, y: 10, item: "lyustra-chernaya" },
      { x: 35, y: 42, to: "centr", label: "В центр зала" },
      { x: 64, y: 38, to: "golubaya", label: "К голубой кухне" },
      { x: 88, y: 42, to: "oreh", label: "К столам из ореха" }
    ] },
    { id: "oreh", floor: "up", name: "Столы из ореха", img: "pano-v-oreh", fov: 217, look: [22, 62], spots: [
      { x: 18, y: 63, item: "solnce" },
      { x: 70, y: 68, item: "keramo-zel" },
      { x: 30, y: 12, item: "lyustra-chernaya" },
      { x: 5, y: 13, item: "lyustra-shary" },
      { x: 12, y: 40, to: "kuhnya", label: "К кухням" },
      { x: 33, y: 42, to: "golubaya", label: "К голубой кухне" },
      { x: 66, y: 40, to: "dal", label: "В дальний зал" }
    ] },
    { id: "dal", floor: "up", name: "Дальний зал", img: "pano-v-dal", fov: 210, look: [55, 55], spots: [
      { x: 10, y: 68, item: "keramo-zel" },
      { x: 45, y: 55, item: "keramo-krug" },
      { x: 58, y: 47, item: "belyj-oval" },
      { x: 77, y: 62, item: "seryj-stol" },
      { x: 16, y: 40, to: "oreh", label: "Назад, к столам из ореха" },
      { x: 50, y: 38, to: "kupe", label: "К шкафам-купе" }
    ] },
    { id: "kupe", floor: "up", name: "У шкафов-купе", img: "pano-v-kupe", fov: 255, look: [56, 56], spots: [
      { x: 52, y: 65, item: "keramo-krug" },
      { x: 72, y: 60, item: "belyj-oval" },
      { x: 92, y: 72, item: "seryj-stol" },
      { x: 8, y: 88, item: "keramo-zel" },
      { x: 8, y: 62, item: "solnce" },
      { x: 11, y: 40, to: "oreh", label: "Назад, к столам из ореха" },
      { x: 84, y: 40, to: "dal", label: "В дальний зал" }
    ] },
    { id: "golubaya", floor: "up", name: "Голубая кухня", img: "pano-v-golubaya", fov: 208, look: [46, 50], spots: [
      { x: 48, y: 40, item: "kuhnya-golubaya" },
      { x: 12, y: 10, item: "lyustra-chernaya" },
      { x: 20, y: 53, item: "solnce" },
      { x: 76, y: 40, item: "shkaf-beton" },
      { x: 20, y: 40, to: "oreh", label: "К столам из ореха" },
      { x: 89, y: 45, to: "onyx", label: "К стойке менеджера" }
    ] },

    /* ---------- нижний этаж ---------- */
    { id: "n-zal", floor: "down", name: "Большой зал", img: "pano-n-zal", fov: 252, look: [50, 56], spots: [
      { x: 10, y: 51, item: "stol-rozovye" },
      { x: 51, y: 72, item: "stol-seryj-bezh" },
      { x: 88, y: 48, item: "stol-sero-goluboj" },
      { x: 50, y: 38, item: "krovat-romb-bezh" },
      { x: 62, y: 35, item: "krovat-temnaya" },
      { x: 22, y: 38, to: "n-stoly", label: "К столам" },
      { x: 94, y: 34, to: "n-spalni", label: "К кроватям" },
      { x: 36, y: 22, to: "n-lyustry", label: "К люстрам" }
    ] },
    { id: "n-lyustry", floor: "down", name: "Люстры над столами", img: "pano-n-lyustry", fov: 330, look: [45, 45], spots: [
      { x: 25, y: 72, item: "stol-rozovye" },
      { x: 50, y: 72, item: "stol-grafit" },
      { x: 63, y: 43, item: "krovat-luchi-seraya" },
      { x: 13, y: 55, item: "stol-oreh-krug-2" },
      { x: 85, y: 40, to: "n-zal", label: "В большой зал" },
      { x: 22, y: 42, to: "n-oreh", label: "К круглым столам" }
    ] },
    { id: "n-spalni", floor: "down", name: "Кровати", img: "pano-n-spalni", fov: 211, look: [45, 56], spots: [
      { x: 18, y: 63, item: "krovat-luchi-bezh" },
      { x: 35, y: 58, item: "stol-oval-tumby" },
      { x: 22, y: 47, item: "krovat-romb-seraya" },
      { x: 72, y: 46, item: "krovat-klassika" },
      { x: 84, y: 62, item: "krovat-volna" },
      { x: 5, y: 82, item: "komod-zoloto" },
      { x: 45, y: 40, to: "n-zal", label: "В большой зал" },
      { x: 60, y: 38, to: "n-ryady", label: "К рядам столов" }
    ] },
    { id: "n-ryady", floor: "down", name: "Ряды столов", img: "pano-n-ryady", fov: 225, look: [55, 56], spots: [
      { x: 42, y: 58, item: "stol-carga" },
      { x: 52, y: 64, item: "stol-molochnyj-serye" },
      { x: 59, y: 54, item: "stol-oreh-mokko" },
      { x: 15, y: 42, to: "n-spalni", label: "К кроватям" },
      { x: 70, y: 40, to: "n-stoly", label: "К столам" },
      { x: 30, y: 38, to: "n-shkafy", label: "К шкафам" }
    ] },
    { id: "n-stoly", floor: "down", name: "Столы и стулья", img: "pano-n-stoly", fov: 203, look: [45, 60], spots: [
      { x: 10, y: 59, item: "stol-oreh-krug-2" },
      { x: 23, y: 53, item: "stol-rozovye" },
      { x: 34, y: 54, item: "stol-grafit" },
      { x: 42, y: 64, item: "stol-medalony" },
      { x: 68, y: 57, item: "stol-seryj-bezh" },
      { x: 88, y: 60, item: "stol-oreh-mokko" },
      { x: 20, y: 38, to: "n-oreh", label: "К круглым столам" },
      { x: 60, y: 40, to: "n-zal", label: "В большой зал" }
    ] },
    { id: "n-oreh", floor: "down", name: "Круглые столы", img: "pano-n-oreh", fov: 203, look: [55, 56], spots: [
      { x: 47, y: 55, item: "stol-rozovye" },
      { x: 75, y: 57, item: "stol-oreh-krug-2" },
      { x: 30, y: 40, to: "n-stoly", label: "К столам" },
      { x: 90, y: 40, to: "n-sinie", label: "К синим стульям" }
    ] },
    { id: "n-hrustal", floor: "down", name: "Хрустальные люстры", img: "pano-n-hrustal", fov: 207, look: [35, 42], spots: [
      { x: 25, y: 45, to: "n-ryady", label: "К рядам столов" },
      { x: 88, y: 40, to: "n-shary", label: "К люстрам-шарам" }
    ] },
    { id: "n-shkafy", floor: "down", name: "Шкафы", img: "pano-n-shkafy", fov: 323, look: [62, 50], spots: [
      { x: 57, y: 45, item: "shkaf-elochka" },
      { x: 81, y: 45, item: "prihozhaya-reyki" },
      { x: 20, y: 45, to: "n-ryady", label: "К рядам столов" }
    ] },
    { id: "n-sinie", floor: "down", name: "Синие стулья", img: "pano-n-sinie", fov: 201, look: [55, 56], spots: [
      { x: 14, y: 62, item: "stol-konus" },
      { x: 12, y: 35, item: "shkaf-zerkalo" },
      { x: 37, y: 47, item: "krovat-elochka" },
      { x: 60, y: 70, item: "stol-oreh-molochnye" },
      { x: 82, y: 58, item: "stol-sinie" },
      { x: 54, y: 50, item: "stol-grafit" },
      { x: 75, y: 37, to: "n-oreh", label: "К круглым столам" },
      { x: 45, y: 33, to: "n-shary", label: "К люстрам-шарам" }
    ] },
    { id: "n-shary", floor: "down", name: "Люстры-шары", img: "pano-n-shary", fov: 215, look: [55, 56], spots: [
      { x: 60, y: 62, item: "stol-mokko" },
      { x: 40, y: 40, to: "n-hrustal", label: "К хрустальным люстрам" },
      { x: 15, y: 45, to: "n-sinie", label: "К синим стульям" }
    ] }
  ]
};
