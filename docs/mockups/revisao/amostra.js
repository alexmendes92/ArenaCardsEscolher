// Amostra local: catálogo, temas das seleções, snapshot público e textos de formatRequest.
const amostra = [
  {
    "id": "2026-LM-ouro",
    "codigo": "LM",
    "nome": "Lionel Messi",
    "ano": "2026",
    "pais": "Argentina",
    "sigla": "ARG",
    "q": 1,
    "cor": "Ouro",
    "preco": 90000,
    "img": "md/2026-LM-ouro",
    "exp": "LM — Lionel Messi (Extra Sticker Legend) · Ouro",
    "tema": [
      "#f1f8fe",
      "#0b2545",
      [
        "#74acdf",
        "#ffffff",
        "#f6b40e"
      ],
      "#abd4f2"
    ]
  },
  {
    "id": "2026-ARG17",
    "codigo": "ARG17",
    "nome": "Lionel Messi",
    "ano": "2026",
    "pais": "Argentina",
    "sigla": "ARG",
    "q": 2,
    "cor": "",
    "preco": 2000,
    "img": "destaques-2026/ARG17",
    "exp": "ARG17 — Lionel Messi",
    "tema": [
      "#f1f8fe",
      "#0b2545",
      [
        "#74acdf",
        "#ffffff",
        "#f6b40e"
      ],
      "#abd4f2"
    ]
  },
  {
    "id": "2026-BRA14",
    "codigo": "BRA14",
    "nome": "Vinicius Júnior",
    "ano": "2026",
    "pais": "Brasil",
    "sigla": "BRA",
    "q": 3,
    "cor": "",
    "preco": 1000,
    "img": "destaques-2026/BRA14",
    "exp": "BRA14 — Vinicius Júnior",
    "tema": [
      "#f6fae8",
      "#0d2b6b",
      [
        "#009c3b",
        "#ffdf00",
        "#002776"
      ],
      "#cde09b"
    ]
  },
  {
    "id": "2026-BRA19",
    "codigo": "BRA19",
    "nome": "Raphinha",
    "ano": "2026",
    "pais": "Brasil",
    "sigla": "BRA",
    "q": 1,
    "cor": "",
    "preco": 500,
    "img": "destaques-2026/BRA19",
    "exp": "BRA19 — Raphinha",
    "tema": [
      "#f6fae8",
      "#0d2b6b",
      [
        "#009c3b",
        "#ffdf00",
        "#002776"
      ],
      "#cde09b"
    ]
  },
  {
    "id": "2022-BRA17",
    "codigo": "BRA17",
    "nome": "Neymar Jr",
    "ano": "2022",
    "pais": "Brasil",
    "sigla": "BRA",
    "q": 1,
    "cor": "",
    "preco": 3000,
    "img": "2022-BRA17",
    "exp": "BRA17 — Neymar Jr",
    "tema": [
      "#f6fae8",
      "#0d2b6b",
      [
        "#009c3b",
        "#ffdf00",
        "#002776"
      ],
      "#cde09b"
    ]
  },
  {
    "id": "2022-BRA20",
    "codigo": "BRA20",
    "nome": "Vinícius Jr",
    "ano": "2022",
    "pais": "Brasil",
    "sigla": "BRA",
    "q": 1,
    "cor": "",
    "preco": 1500,
    "img": "2022-BRA20",
    "exp": "BRA20 — Vinícius Jr",
    "tema": [
      "#f6fae8",
      "#0d2b6b",
      [
        "#009c3b",
        "#ffdf00",
        "#002776"
      ],
      "#cde09b"
    ]
  },
  {
    "id": "2022-POR12",
    "codigo": "POR12",
    "nome": "Bruno Fernandes",
    "ano": "2022",
    "pais": "Portugal",
    "sigla": "POR",
    "q": 1,
    "cor": "",
    "preco": 300,
    "img": "2022-POR12",
    "exp": "POR12 — Bruno Fernandes",
    "tema": [
      "#fcf2f3",
      "#ffffff",
      [
        "#046a38",
        "#c8102e",
        "#f2c744"
      ],
      "#e3b5bc"
    ]
  },
  {
    "id": "2022-POR18",
    "codigo": "POR18",
    "nome": "Cristiano Ronaldo",
    "ano": "2022",
    "pais": "Portugal",
    "sigla": "POR",
    "q": 2,
    "cor": "",
    "preco": 5000,
    "img": "2022-POR18",
    "exp": "POR18 — Cristiano Ronaldo",
    "tema": [
      "#fcf2f3",
      "#ffffff",
      [
        "#046a38",
        "#c8102e",
        "#f2c744"
      ],
      "#e3b5bc"
    ]
  }
]

// ArenaCardsMark oficial e ícones Lucide.
const icones = {
  "ArrowLeft": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-arrow-left\" aria-hidden=\"true\"><path d=\"m12 19-7-7 7-7\"></path><path d=\"M19 12H5\"></path></svg>",
  "ArrowRight": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-arrow-right\" aria-hidden=\"true\"><path d=\"M5 12h14\"></path><path d=\"m12 5 7 7-7 7\"></path></svg>",
  "Check": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-check\" aria-hidden=\"true\"><path d=\"M20 6 9 17l-5-5\"></path></svg>",
  "ChevronRight": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-chevron-right\" aria-hidden=\"true\"><path d=\"m9 18 6-6-6-6\"></path></svg>",
  "ChevronLeft": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-chevron-left\" aria-hidden=\"true\"><path d=\"m15 18-6-6 6-6\"></path></svg>",
  "Plus": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-plus\" aria-hidden=\"true\"><path d=\"M5 12h14\"></path><path d=\"M12 5v14\"></path></svg>",
  "Minus": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-minus\" aria-hidden=\"true\"><path d=\"M5 12h14\"></path></svg>",
  "Trash2": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-trash2 lucide-trash-2\" aria-hidden=\"true\"><path d=\"M10 11v6\"></path><path d=\"M14 11v6\"></path><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"></path><path d=\"M3 6h18\"></path><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"></path></svg>",
  "X": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-x\" aria-hidden=\"true\"><path d=\"M18 6 6 18\"></path><path d=\"m6 6 12 12\"></path></svg>",
  "Undo2": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-undo2 lucide-undo-2\" aria-hidden=\"true\"><path d=\"M9 14 4 9l5-5\"></path><path d=\"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11\"></path></svg>",
  "Layers3": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-layers\" aria-hidden=\"true\"><path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"></path><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"></path><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"></path></svg>",
  "BookOpen": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-book-open\" aria-hidden=\"true\"><path d=\"M12 7v14\"></path><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"></path></svg>",
  "RotateCcw": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-rotate-ccw\" aria-hidden=\"true\"><path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"></path><path d=\"M3 3v5h5\"></path></svg>",
  "LayoutGrid": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-layout-grid\" aria-hidden=\"true\"><rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"></rect><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"></rect><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"></rect><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"></rect></svg>",
  "Copy": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-copy\" aria-hidden=\"true\"><rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"></rect><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"></path></svg>",
  "Sparkles": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-sparkles\" aria-hidden=\"true\"><path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"></path><path d=\"M20 2v4\"></path><path d=\"M22 4h-4\"></path><circle cx=\"4\" cy=\"20\" r=\"2\"></circle></svg>",
  "ArrowUpRight": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-arrow-up-right\" aria-hidden=\"true\"><path d=\"M7 7h10v10\"></path><path d=\"M7 17 17 7\"></path></svg>",
  "CheckCheck": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-check-check\" aria-hidden=\"true\"><path d=\"M18 6 7 17l-5-5\"></path><path d=\"m22 10-7.5 7.5L13 16\"></path></svg>",
  "Mark": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" width=\"38\" height=\"38\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M 20.59 103.48 L 32.03 16.35 A 5 5 0 0 1 36.99 12 L 56 12 L 100 56 L 100 104 A 4 4 0 0 1 96 108 L 78 108 L 72 84 L 48 84 L 42 108 L 24.56 108 A 4 4 0 0 1 20.59 103.48 Z M 59.5 37 L 46.5 68 L 72.5 68 Z\" fill=\"#0F3527\" fill-rule=\"evenodd\"></path><path d=\"M 69 12 L 95 12 A 5 5 0 0 1 100 17 L 100 43 Z\" fill=\"#B67C10\"></path></svg>",
  "MarkLight": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" width=\"38\" height=\"38\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M 20.59 103.48 L 32.03 16.35 A 5 5 0 0 1 36.99 12 L 56 12 L 100 56 L 100 104 A 4 4 0 0 1 96 108 L 78 108 L 72 84 L 48 84 L 42 108 L 24.56 108 A 4 4 0 0 1 20.59 103.48 Z M 59.5 37 L 46.5 68 L 72.5 68 Z\" fill=\"#F2F0E8\" fill-rule=\"evenodd\"></path><path d=\"M 69 12 L 95 12 A 5 5 0 0 1 100 17 L 100 43 Z\" fill=\"#E8C568\"></path></svg>"
}
