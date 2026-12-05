/* Каталог Aziz: разделы и товары.
   Чтобы добавить товар, скопируйте любой блок { ... }, вставьте ниже и поменяйте текст.
   Кавычки и запятые не удаляйте.

   id        короткое имя латиницей, без пробелов. Нужно для ссылки и сердечка.
   sec       раздел: kuhni, shkafy, spalni, gostinye, prihozhie, detskie, stoly, svet, drugoe
   name      название на карточке
   text      цвет, материал, что внутри
   size      размер, если есть
   price     цена в рублях. 0 = «Цена по запросу»
   rate      вместо цены: цена за метр из config.js (kitchen, wardrobe, sliding, tv, hall)
   status    salon = образец в салоне, stock = в наличии, order = на заказ
   photos    фото из папки img. "oreh-1" = файлы img/oreh-1-800.webp и img/oreh-1-1200.webp
   pos       какую часть первого фото показать на карточке, например "50% 100%" = низ
   spin      true = фото это ракурсы одной вещи по кругу: в окне товара их можно «крутить» пальцем
   studio    true = вещь вырезана и стоит на светлом фоне (фон окна под фото тоже светлый)
   frames    кадры облёта из видео: { k: "lyustra-lepestki", n: 24 } = img/lyustra-lepestki-s01-800.webp ... s24
   Раздел без товаров на сайте не показывается. */
window.AZIZ_CATALOG = {

  sections: [
    { id: "kuhni", name: "Кухни" },
    { id: "shkafy", name: "Шкафы, купе и гардеробные" },
    { id: "spalni", name: "Спальни" },
    { id: "gostinye", name: "Гостиные и ТВ-зоны" },
    { id: "prihozhie", name: "Прихожие" },
    { id: "detskie", name: "Детские" },
    { id: "stoly", name: "Столы и стулья", link: ["Собрать комплект: стол и стулья", "index.html#stoly"] },
    { id: "svet", name: "Люстры и свет" },
    { id: "drugoe", name: "Другое" }
  ],

  items: [
    { id: "salon-1", sec: "kuhni", name: "Кухня в стиле хай-тек", text: "Материал AGT. Можно посмотреть в салоне.",
      rate: "kitchen", status: "salon", photos: ["salon-1"] },
    { id: "salon-2", sec: "kuhni", name: "Тёмная кухня с витринами", text: "Строгие тёмные фасады и витрины. Можно посмотреть в салоне.",
      rate: "kitchen", status: "salon", photos: ["salon-2"], pos: "40% 50%" },
    { id: "oreh", sec: "kuhni", name: "Кухня с витриной", text: "Низ под орех, светлый верх до потолка, витрина с подсветкой.",
      rate: "kitchen", status: "order", photos: ["oreh-1", "oreh-2", "oreh-3", "oreh-4", "oreh-5", "oreh-6"] },
    { id: "sery", sec: "kuhni", name: "Серая угловая кухня", text: "Матовые фасады, шкафы до потолка, чёрная техника.",
      rate: "kitchen", status: "order", photos: ["sery-1", "sery-2", "sery-3", "sery-4", "sery-5"] },
    { id: "belaya", sec: "kuhni", name: "Белая кухня", text: "Фасады с рамкой, фартук под мрамор.",
      rate: "kitchen", status: "order", photos: ["belaya-1", "belaya-2", "belaya-3", "belaya-4", "belaya-5"] },
    { id: "mdf", sec: "kuhni", name: "Кухня из МДФ", text: "Белый верх, бежевый низ, всё по желанию клиентки.",
      rate: "kitchen", status: "order", photos: ["mdf-1", "mdf-2", "mdf-3", "mdf-4", "mdf-5"] },

    { id: "spalnya", sec: "shkafy", name: "Шкаф в спальню", text: "Рифлёные двери и большое зеркало.",
      rate: "wardrobe", status: "order", photos: ["spalnya-1"] },
    { id: "baget", sec: "shkafy", name: "Шкаф из МДФ с багетами", text: "Классические двери с рамкой.",
      rate: "wardrobe", status: "order", photos: ["baget-1"] },

    { id: "tv", sec: "gostinye", name: "Шкаф с ТВ-зоной", text: "Белые фасады, ниша под орех, ручки под латунь.",
      rate: "tv", status: "order", photos: ["tv-1", "tv-2", "tv-3", "tv-4"] },

    { id: "devochka", sec: "detskie", name: "Комната для девочки", text: "Шкафы, полки и место для дивана в нише.",
      status: "order", photos: ["devochka-1"] },

    { id: "solnce", sec: "stoly", name: "Стол «Солнце» и шесть стульев", text: "Круглый раскладной стол из американского ореха, шпон лучами от центра. Стулья в рогожке с ореховой спинкой. Можно посмотреть в салоне.",
      price: 0, status: "salon", photos: ["solnce-1", "solnce-2", "solnce-3", "solnce-4"], spin: true, studio: true },
    { id: "belyj-oval", sec: "stoly", name: "Белый овальный стол и шесть стульев", text: "Светлая столешница под дерево, рифлёная ножка. Стулья с ореховой спинкой. Можно посмотреть в салоне.",
      price: 0, status: "salon", photos: ["belyj-oval-1", "belyj-oval-2", "belyj-oval-3"], spin: true, studio: true },
    { id: "keramo-krug", sec: "stoly", name: "Круглый стол с керамогранитом", text: "Белый «мрамор» из керамогранита, рифлёная ножка под орех. Стулья в бежевом велюре. Можно посмотреть в салоне.",
      size: "95 × 95 см", price: 0, status: "salon", photos: ["keramo-krug-1", "keramo-krug-2"], spin: true, studio: true },
    { id: "oreh-oval", sec: "stoly", name: "Овальный стол из ореха", text: "Шпон лучами, ножка-цилиндр. Стулья с гнутой ореховой спинкой. Можно посмотреть в салоне.",
      price: 0, status: "salon", photos: ["oreh-oval-1", "oreh-oval-2"], spin: true, studio: true },
    { id: "oreh-kresla", sec: "stoly", name: "Тёмный стол и мягкие кресла", text: "Стол цвета тёмного ореха на рифлёной ножке, четыре кресла с подлокотниками. Можно посмотреть в салоне.",
      price: 0, status: "salon", photos: ["oreh-kresla-1", "oreh-kresla-2", "oreh-kresla-3"], spin: true, studio: true },
    { id: "seryj-stol", sec: "stoly", name: "Светлый стол и серо-голубые стулья", text: "Раскладной стол на рифлёной ножке. Стулья в велюре со стёжкой ромбом. Можно посмотреть в салоне.",
      price: 0, status: "salon", photos: ["seryj-stol-1", "seryj-stol-2", "seryj-stol-3"], spin: true, studio: true },
    { id: "keramo-zel", sec: "stoly", name: "Стол с керамогранитом и пудровые стулья", text: "Серый «мрамор» из керамогранита. Стулья на оливковых ножках. Можно посмотреть в салоне.",
      price: 0, status: "salon", photos: ["keramo-zel-1", "keramo-zel-2"], spin: true, studio: true },
    { id: "stol-oreh", sec: "stoly", name: "Стол «Американский орех»", text: "Можно посмотреть в салоне. Наличие подтвердит менеджер.",
      size: "130–160 × 80–90 см", price: 40000, status: "salon", photos: ["stol-2"] },
    { id: "stol-oreh-big", sec: "stoly", name: "Стол «Американский орех», большой", text: "Овальный. Можно посмотреть в салоне. Наличие подтвердит менеджер.",
      size: "160–200 × 100 см", price: 70000, status: "salon", photos: ["salon-2"], pos: "92% 100%" },
    { id: "stol-keramo", sec: "stoly", name: "Стол, керамогранит", text: "Столешница из керамогранита, декоративная ножка.",
      price: 0, status: "salon", photos: ["stol-1"] },

    { id: "lyustra-lepestki", sec: "svet", name: "Люстра «Лепестки»", text: "Матовые стеклянные лепестки на золотом каркасе. Мягкий рассеянный свет. Висит в салоне.",
      price: 0, status: "salon", photos: ["lyustra-lepestki-1"], frames: { k: "lyustra-lepestki", n: 24 } },
    { id: "lyustra-kaskad", sec: "svet", name: "Хрустальная люстра «Каскад»", text: "Ярусы хрустальных подвесок, играет светом со всех сторон. Висит в салоне.",
      price: 0, status: "salon", photos: ["lyustra-kaskad-1"], frames: { k: "lyustra-kaskad", n: 24 } },
    { id: "lyustra-zoloto", sec: "svet", name: "Люстра с хрустальным обручем", text: "Золотые рожки-свечи внутри хрустального кольца. Висит в салоне.",
      price: 0, status: "salon", photos: ["lyustra-zoloto-1"], frames: { k: "lyustra-zoloto", n: 24 } }
  ]
};
