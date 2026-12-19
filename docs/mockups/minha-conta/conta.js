(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_ADDRESSES = 20;
  const VALID_UFS = new Set([
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
    'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
  ]);

  const SAMPLE_EDITION = 'Copa 2026';
  const SAMPLE_ITEMS = [
    'BRA1 — Escudo do Brasil (BRA1)',
    'BRA2 — Alisson',
    'ARG1 — Escudo da Argentina (ARG1)',
    'ARG2 — Emiliano Martinez',
    'POR1 — Escudo de Portugal (POR1)',
    'POR2 — Diogo Costa',
  ];
  const SAMPLE_MESSAGE = [
    'Olá, ArenaCards! Gostaria de cotar estas figurinhas:',
    '',
    SAMPLE_EDITION + ':',
    ...SAMPLE_ITEMS,
    '',
    'Podem confirmar disponibilidade e valor, por favor?',
  ].join('\n');

  const ACCOUNT_NAME = 'Marina Costa';
  const ACCOUNT_PHONE_MASKED = '(11) 9••••-••••';
  const ACCOUNT_PHONE_FULL = '(11) 98765-4321';

  const INITIAL_ADDRESSES = [
    {
      id: 'addr-1',
      cep: '04000000',
      street: 'Rua das Palmeiras',
      number: '128',
      complement: 'Apto 42',
      neighborhood: 'Vila Mariana',
      city: 'São Paulo',
      uf: 'SP',
      art: 'casa',
      fromLegacy: false,
    },
    {
      id: 'addr-2',
      cep: '01000000',
      street: 'Av. dos Campeões',
      number: '950',
      complement: 'Sala 305',
      neighborhood: 'Centro',
      city: 'São Paulo',
      uf: 'SP',
      art: 'predio',
      fromLegacy: false,
    },
  ];

  const LEGACY_ADDRESS = {
    cep: '13000000',
    neighborhood: 'Cambuí',
    city: 'Campinas',
    uf: 'SP',
    maskedLine: 'Campinas, SP · CEP 130••-•••',
    originalLine: 'Av. Exemplo Antigo, 410 - Apto 12 - Cambuí - Campinas/SP - CEP 13000-000',
  };

  const ICON_PATHS = {
    layers: [
      ['path', { d: 'm12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z' }],
      ['path', { d: 'm22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65' }],
      ['path', { d: 'm22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65' }],
    ],
    logout: [
      ['path', { d: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' }],
      ['polyline', { points: '16 17 21 12 16 7' }],
      ['line', { x1: '21', x2: '9', y1: '12', y2: '12' }],
    ],
    login: [
      ['path', { d: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4' }],
      ['polyline', { points: '10 17 15 12 10 7' }],
      ['line', { x1: '15', x2: '3', y1: '12', y2: '12' }],
    ],
    smartphone: [
      ['rect', { width: '14', height: '20', x: '5', y: '2', rx: '2', ry: '2' }],
      ['path', { d: 'M12 18h.01' }],
    ],
    eye: [
      ['path', { d: 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0' }],
      ['circle', { cx: '12', cy: '12', r: '3' }],
    ],
    eyeOff: [
      ['path', { d: 'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49' }],
      ['path', { d: 'M14.084 14.158a3 3 0 0 1-4.242-4.242' }],
      ['path', { d: 'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143' }],
      ['path', { d: 'm2 2 20 20' }],
    ],
    plus: [
      ['path', { d: 'M5 12h14' }],
      ['path', { d: 'M12 5v14' }],
    ],
    pencil: [
      ['path', { d: 'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z' }],
      ['path', { d: 'm15 5 4 4' }],
    ],
    trash: [
      ['path', { d: 'M3 6h18' }],
      ['path', { d: 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6' }],
      ['path', { d: 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2' }],
      ['line', { x1: '10', x2: '10', y1: '11', y2: '17' }],
      ['line', { x1: '14', x2: '14', y1: '11', y2: '17' }],
    ],
    arrowRight: [
      ['path', { d: 'M5 12h14' }],
      ['path', { d: 'm12 5 7 7-7 7' }],
    ],
    arrowLeft: [
      ['path', { d: 'm12 19-7-7 7-7' }],
      ['path', { d: 'M19 12H5' }],
    ],
    history: [
      ['path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }],
      ['path', { d: 'M3 3v5h5' }],
      ['path', { d: 'M12 7v5l4 2' }],
    ],
    chevronRight: [
      ['path', { d: 'm9 18 6-6-6-6' }],
    ],
    lock: [
      ['rect', { width: '18', height: '11', x: '3', y: '11', rx: '2', ry: '2' }],
      ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }],
    ],
    x: [
      ['path', { d: 'M18 6 6 18' }],
      ['path', { d: 'm6 6 12 12' }],
    ],
    check: [
      ['path', { d: 'M20 6 9 17l-5-5' }],
    ],
    mapPin: [
      ['path', { d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0' }],
      ['circle', { cx: '12', cy: '10', r: '3' }],
    ],
    copy: [
      ['rect', { width: '14', height: '14', x: '8', y: '8', rx: '2', ry: '2' }],
      ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }],
    ],
    refresh: [
      ['path', { d: 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8' }],
      ['path', { d: 'M21 3v5h-5' }],
      ['path', { d: 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16' }],
      ['path', { d: 'M8 16H3v5' }],
    ],
  };

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        if (value === undefined || value === null || value === false) continue;
        if (key === 'className') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key.startsWith('on') && typeof value === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), value);
        } else {
          node.setAttribute(key, value === true ? '' : String(value));
        }
      }
    }
    for (const child of children) {
      if (child === null || child === undefined || child === false) continue;
      node.append(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        node.setAttribute(key, String(value));
      }
    }
    return node;
  }

  function createIcon(name, size = 18, strokeWidth = 2, className = '') {
    const attrs = {
      viewBox: '0 0 24 24',
      width: size,
      height: size,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    };
    if (className) attrs.class = className;
    const svg = svgEl('svg', attrs);
    const shapes = ICON_PATHS[name] || [];
    for (const [tag, shapeAttrs] of shapes) {
      svg.append(svgEl(tag, shapeAttrs));
    }
    return svg;
  }

  function digits(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function formatCep(value) {
    const clean = digits(value).slice(0, 8);
    return clean.length > 5 ? clean.slice(0, 5) + '-' + clean.slice(5) : clean;
  }

  function cleanText(value) {
    return String(value || '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function addressFingerprint(addr) {
    return [
      digits(addr.cep),
      cleanText(addr.street).toLowerCase(),
      cleanText(addr.number).toLowerCase(),
      cleanText(addr.complement).toLowerCase(),
      cleanText(addr.neighborhood).toLowerCase(),
      cleanText(addr.city).toLowerCase(),
      cleanText(addr.uf).toUpperCase(),
    ].join('|');
  }

  function isSameAddress(a, b) {
    if (!a || !b) return false;
    return addressFingerprint(a) === addressFingerprint(b);
  }

  function formatAddressDetail(addr) {
    return [cleanText(addr.complement), cleanText(addr.neighborhood)].filter(Boolean).join(' · ');
  }

  function formatAddressOneLine(addr) {
    const head = cleanText(addr.street) + ', ' + cleanText(addr.number);
    const mid = formatAddressDetail(addr);
    const tail = cleanText(addr.city) + ', ' + cleanText(addr.uf) + ' · CEP ' + formatCep(addr.cep);
    return [head, mid, tail].filter(Boolean).join(' · ');
  }

  function inferArt(complement, index) {
    if (/(apto|apt|sala|bloco|andar|conj|ed\.|edificio|edifício|flat|kit)/i.test(complement || '')) {
      return 'predio';
    }
    return index % 2 === 0 ? 'casa' : 'predio';
  }

  const app = document.getElementById('app');
  const topbarActions = document.getElementById('topbar-actions');
  const announcer = document.getElementById('announcer');
  const params = new URLSearchParams(window.location.search);
  const onlyCopy = params.getAll('canal').some((value) => value.trim().toLowerCase() === 'ml');

  function announce(text) {
    if (!announcer) return;
    announcer.textContent = '';
    requestAnimationFrame(() => {
      announcer.textContent = text;
    });
  }

  // Compliance Mercado Livre (?canal=ml e variações com espaços/caixa como ?canal=%20ML%20)
  // Verificado antes de montar qualquer estado ou elemento de conta.
  if (onlyCopy) {
    document.title = 'Copie sua lista · ArenaCards';
    document.body.dataset.channel = 'ml';
    if (topbarActions) {
      topbarActions.hidden = true;
      topbarActions.replaceChildren();
    }

    const textarea = el('textarea', {
      id: 'ml-message',
      className: 'ml-textarea',
      readonly: true,
      'aria-label': 'Lista de figurinhas para copiar',
    });
    textarea.value = SAMPLE_MESSAGE;

    const status = el('p', { className: 'ml-status', role: 'status', 'aria-live': 'polite' });
    const copyLabel = el('span', { text: 'Copiar lista' });
    const copyBtn = el(
      'button',
      {
        type: 'button',
        className: 'btn-primary',
        onClick: async () => {
          try {
            if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
              throw new Error('Clipboard unavailable');
            }
            await navigator.clipboard.writeText(textarea.value);
            copyLabel.textContent = 'Copiar novamente';
            status.textContent = 'Lista copiada. Cole na conversa do pedido.';
            announce('Lista copiada.');
          } catch {
            textarea.focus();
            textarea.select();
            status.textContent = 'Use a opção Copiar no texto selecionado.';
            announce('Use a opção Copiar no texto selecionado.');
          }
        },
      },
      createIcon('copy', 18),
      copyLabel
    );

    app.replaceChildren(
      el(
        'section',
        { className: 'ml-card', 'aria-labelledby': 'ml-title' },
        el('h1', { id: 'ml-title', text: 'Copie sua lista' }),
        el('p', { text: 'Cole a lista na conversa do pedido no Mercado Livre.' }),
        textarea,
        el('div', { className: 'ml-actions' }, copyBtn),
        status
      ),
      el(
        'footer',
        { className: 'page-footer' },
        createIcon('lock', 14, 1.8),
        'Protótipo · Nada é salvo ou enviado.'
      )
    );
    return;
  }

  // Modo conta offline (simulação em memória, sem persistência nem rede)
  document.title = 'Minha conta · ArenaCards';

  const hasSimulatedFailure = ['1', 'true', 'sim'].includes(
    (params.get('falha') || '').trim().toLowerCase()
  );

  const state = {
    mode: hasSimulatedFailure ? 'error' : 'account',
    revealPhone: false,
    guestCodeRequested: false,
    nextSeq: 3,
    addresses: INITIAL_ADDRESSES.map((item) => ({ ...item })),
    legacySaved: false,
    activeDelivery: null,
  };

  let activeDialog = null;
  let lastFocusKey = null;

  function findFocusTarget(key) {
    return document.querySelector(`[data-focus-key="${key}"]`);
  }

  function restoreFocus(fallbackKey) {
    const keys = [fallbackKey, lastFocusKey, 'add-address', 'empty-add', 'page-heading'].filter(Boolean);
    lastFocusKey = null;
    requestAnimationFrame(() => {
      for (const key of keys) {
        const target = findFocusTarget(key);
        if (target && !target.disabled && target.offsetParent !== null) {
          target.focus();
          return;
        }
      }
      const fallbackHeading = app.querySelector('h1, h2');
      if (fallbackHeading) {
        if (!fallbackHeading.hasAttribute('tabindex')) fallbackHeading.setAttribute('tabindex', '-1');
        fallbackHeading.focus();
      }
    });
  }

  function closeActiveDialog(fallbackFocusKey) {
    if (!activeDialog) return;
    const dlg = activeDialog;
    activeDialog = null;
    if (dlg.open) dlg.close();
    dlg.remove();
    restoreFocus(fallbackFocusKey);
  }

  function openDialog({ title, triggerKey, bodyNodes, onCancelFocusKey, labelledId = 'dialog-title' }) {
    if (activeDialog) {
      if (activeDialog.open) activeDialog.close();
      activeDialog.remove();
      activeDialog = null;
    }
    lastFocusKey = triggerKey || null;

    const dialog = el('dialog', {
      className: 'ac-dialog',
      'aria-labelledby': labelledId,
    });

    const closeBtn = el(
      'button',
      {
        type: 'button',
        className: 'dialog-close',
        'aria-label': 'Fechar janela',
        onClick: () => closeActiveDialog(onCancelFocusKey),
      },
      createIcon('x', 20)
    );

    const head = el(
      'div',
      { className: 'dialog-head' },
      el('h2', { id: labelledId, text: title }),
      closeBtn
    );

    const body = el('div', { className: 'dialog-body' }, ...bodyNodes);
    dialog.append(head, body);

    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeActiveDialog(onCancelFocusKey);
    });

    let pointerStartedInside = false;
    dialog.addEventListener('pointerdown', (event) => {
      pointerStartedInside = event.target !== dialog;
    });

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog && !pointerStartedInside) {
        closeActiveDialog(onCancelFocusKey);
      }
      pointerStartedInside = false;
    });

    document.body.append(dialog);
    activeDialog = dialog;
    dialog.showModal();

    const preferredFocus = dialog.querySelector('[autofocus]');
    if (preferredFocus && document.activeElement !== preferredFocus) {
      preferredFocus.focus();
    }

    return dialog;
  }

  function openListDialog(triggerKey) {
    const itemsList = el(
      'ul',
      { className: 'sticker-list' },
      ...SAMPLE_ITEMS.map((item) => el('li', { text: item }))
    );

    const deliveryBox = state.activeDelivery
      ? el(
          'div',
          { className: 'list-delivery-box' },
          el('strong', { text: 'Entrega selecionada' }),
          el('p', { text: ACCOUNT_NAME + ' · ' + (state.revealPhone ? ACCOUNT_PHONE_FULL : ACCOUNT_PHONE_MASKED) }),
          el('p', { text: formatAddressOneLine(state.activeDelivery) })
        )
      : el(
          'div',
          { className: 'list-delivery-box' },
          el('strong', { text: 'Entrega selecionada' }),
          el('p', { text: 'Nenhum endereço definido para esta lista.' })
        );

    openDialog({
      title: 'Minha lista (' + SAMPLE_ITEMS.length + ' figurinhas)',
      triggerKey,
      bodyNodes: [
        el('p', { className: 'dialog-note', text: SAMPLE_EDITION + ' · Simulação local sem envio' }),
        itemsList,
        deliveryBox,
        el(
          'div',
          { className: 'dialog-actions' },
          el('button', {
            type: 'button',
            className: 'btn-primary',
            autofocus: true,
            text: 'Fechar',
            onClick: () => closeActiveDialog(),
          })
        ),
      ],
    });
  }

  function openAddressDialog({ editingId, fromLegacy, triggerKey }) {
    const editing = editingId
      ? state.addresses.find((item) => item.id === editingId) || null
      : null;

    if (editingId && !editing) return;

    if (!editing && state.addresses.length >= MAX_ADDRESSES) {
      announce('Limite de 20 endereços atingido.');
      return;
    }

    const initialValues = editing
      ? {
          cep: formatCep(editing.cep),
          street: editing.street,
          number: editing.number,
          complement: editing.complement || '',
          neighborhood: editing.neighborhood || '',
          city: editing.city,
          uf: editing.uf,
        }
      : fromLegacy
        ? {
            cep: formatCep(LEGACY_ADDRESS.cep),
            street: '',
            number: '',
            complement: '',
            neighborhood: LEGACY_ADDRESS.neighborhood,
            city: LEGACY_ADDRESS.city,
            uf: LEGACY_ADDRESS.uf,
          }
        : {
            cep: '',
            street: '',
            number: '',
            complement: '',
            neighborhood: '',
            city: '',
            uf: '',
          };

    const form = el('form', { className: 'address-form', novalidate: true, autocomplete: 'off' });
    const inputs = {};
    const errors = {};

    const fieldsConfig = [
      { key: 'cep', label: 'CEP', maxLength: 14, inputMode: 'numeric', placeholder: '00000-000', optional: false },
      { key: 'street', label: 'Rua ou avenida', maxLength: 180, inputMode: 'text', placeholder: 'Ex.: Rua das Flores', optional: false },
      { key: 'number', label: 'Número', maxLength: 20, inputMode: 'text', placeholder: 'Ex.: 128', optional: false },
      { key: 'complement', label: 'Complemento (opcional)', maxLength: 120, inputMode: 'text', placeholder: 'Apto, sala, bloco', optional: true },
      { key: 'neighborhood', label: 'Bairro (opcional)', maxLength: 100, inputMode: 'text', placeholder: 'Ex.: Centro', optional: true },
      { key: 'city', label: 'Cidade', maxLength: 100, inputMode: 'text', placeholder: 'Ex.: São Paulo', optional: false },
      { key: 'uf', label: 'UF', maxLength: 2, inputMode: 'text', placeholder: 'SP', optional: false },
    ];

    for (const cfg of fieldsConfig) {
      const inputId = 'field-' + cfg.key;
      const errId = 'err-' + cfg.key;
      const input = el('input', {
        id: inputId,
        name: cfg.key,
        type: 'text',
        inputmode: cfg.inputMode,
        maxlength: cfg.maxLength,
        placeholder: cfg.placeholder,
        autofocus: cfg.key === (fromLegacy ? 'street' : 'cep'),
        'aria-describedby': errId,
        required: !cfg.optional,
      });
      input.value = initialValues[cfg.key];

      if (cfg.key === 'cep') {
        input.addEventListener('input', () => {
          input.value = formatCep(input.value);
          clearFieldError(cfg.key);
        });
      } else if (cfg.key === 'uf') {
        input.addEventListener('input', () => {
          input.value = input.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
          clearFieldError(cfg.key);
        });
      } else {
        input.addEventListener('input', () => clearFieldError(cfg.key));
      }

      const errorSpan = el('span', { id: errId, className: 'field-error', role: 'alert' });
      inputs[cfg.key] = input;
      errors[cfg.key] = errorSpan;

      form.append(
        el(
          'div',
          { className: 'field field--' + cfg.key },
          el('label', { for: inputId, text: cfg.label }),
          input,
          errorSpan
        )
      );
    }

    const globalError = el('p', { className: 'form-global-error', role: 'alert' });
    form.append(globalError);

    function clearFieldError(key) {
      errors[key].textContent = '';
      inputs[key].removeAttribute('aria-invalid');
      globalError.textContent = '';
    }

    function setFieldError(key, msg) {
      errors[key].textContent = msg;
      inputs[key].setAttribute('aria-invalid', 'true');
    }

    form.append(
      el(
        'div',
        { className: 'dialog-actions' },
        el('button', {
          type: 'button',
          className: 'btn-secondary',
          text: 'Cancelar',
          onClick: () => closeActiveDialog(),
        }),
        el('button', {
          type: 'submit',
          className: 'btn-primary',
          text: fromLegacy ? 'Salvar endereço revisado' : editing ? 'Salvar alterações' : 'Salvar endereço',
        })
      )
    );

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      globalError.textContent = '';
      let firstInvalid = null;

      const candidate = {
        cep: digits(inputs.cep.value).slice(0, 8),
        street: cleanText(inputs.street.value).slice(0, 180),
        number: cleanText(inputs.number.value).slice(0, 20),
        complement: cleanText(inputs.complement.value).slice(0, 120),
        neighborhood: cleanText(inputs.neighborhood.value).slice(0, 100),
        city: cleanText(inputs.city.value).slice(0, 100),
        uf: cleanText(inputs.uf.value).toUpperCase().slice(0, 2),
      };

      const check = (key, valid, msg) => {
        if (!valid) {
          setFieldError(key, msg);
          if (!firstInvalid) firstInvalid = inputs[key];
        } else {
          clearFieldError(key);
        }
      };

      check('cep', candidate.cep.length === 8, 'Informe um CEP com 8 dígitos.');
      check('street', candidate.street.length > 0, 'Informe a rua ou avenida.');
      check('number', candidate.number.length > 0, 'Informe o número.');
      check('city', candidate.city.length > 0, 'Informe a cidade.');
      check('uf', VALID_UFS.has(candidate.uf), 'Informe uma UF válida.');

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      if (!editing && state.addresses.length >= MAX_ADDRESSES) {
        globalError.textContent = 'Você já atingiu o limite de 20 endereços nesta simulação.';
        return;
      }

      const fp = addressFingerprint(candidate);
      const duplicate = state.addresses.some(
        (item) => item.id !== editing?.id && addressFingerprint(item) === fp
      );
      if (duplicate) {
        setFieldError('street', 'Este endereço já está salvo.');
        inputs.street.focus();
        return;
      }

      if (editing) {
        const idx = state.addresses.findIndex((item) => item.id === editing.id);
        if (idx !== -1) {
          state.addresses[idx] = {
            ...state.addresses[idx],
            ...candidate,
          };
        }
        render();
        closeActiveDialog('edit-' + editing.id);
        announce('Endereço atualizado.');
      } else {
        const newId = 'addr-' + state.nextSeq++;
        const newAddress = {
          id: newId,
          ...candidate,
          art: inferArt(candidate.complement, state.addresses.length),
          fromLegacy: Boolean(fromLegacy),
        };
        state.addresses.push(newAddress);
        if (fromLegacy) state.legacySaved = true;
        render();
        closeActiveDialog('use-' + newId);
        announce(
          fromLegacy
            ? 'Endereço da compra anterior salvo. Ele não foi selecionado automaticamente para entrega.'
            : 'Endereço adicionado.'
        );
      }
    });

    const bodyNodes = [];
    if (fromLegacy) {
      bodyNodes.push(
        el(
          'div',
          { className: 'dialog-legacy-box' },
          el('strong', { text: 'Registro da compra anterior' }),
          el('p', { text: LEGACY_ADDRESS.originalLine }),
          el('small', { text: 'Confira e preencha a rua e o número para salvar. Salvar não define a entrega automaticamente.' })
        )
      );
    }
    bodyNodes.push(form);

    openDialog({
      title: fromLegacy ? 'Revisar endereço anterior' : editing ? 'Editar endereço' : 'Adicionar endereço',
      triggerKey,
      bodyNodes,
    });
  }

  function openDeleteDialog(addrId, triggerKey) {
    const addr = state.addresses.find((item) => item.id === addrId);
    if (!addr) return;

    const notes = [];
    if (state.activeDelivery && state.activeDelivery.addressId === addr.id) {
      notes.push('Sua lista ficará sem endereço de entrega selecionado.');
    }
    if (addr.fromLegacy) {
      notes.push('O endereço da compra anterior voltará a aparecer para revisão.');
    }

    openDialog({
      title: 'Excluir endereço?',
      triggerKey,
      bodyNodes: [
        el(
          'div',
          { className: 'dialog-preview' },
          el('strong', { text: addr.street + ', ' + addr.number }),
          formatAddressDetail(addr) ? el('span', { text: formatAddressDetail(addr) }) : null,
          el('span', { text: addr.city + ', ' + addr.uf }),
          el('span', { text: 'CEP ' + formatCep(addr.cep) })
        ),
        notes.length > 0
          ? el('p', { className: 'dialog-note dialog-note--danger', text: notes.join(' ') })
          : el('p', { className: 'dialog-note', text: 'Esta ação remove o endereço salvo desta sessão simulada.' }),
        el(
          'div',
          { className: 'dialog-actions' },
          el('button', {
            type: 'button',
            className: 'btn-secondary',
            autofocus: true,
            text: 'Cancelar',
            onClick: () => closeActiveDialog(),
          }),
          el('button', {
            type: 'button',
            className: 'btn-danger-solid',
            text: 'Excluir endereço',
            onClick: () => {
              const target = state.addresses.find((item) => item.id === addrId);
              if (!target) {
                closeActiveDialog('addresses-heading');
                return;
              }
              state.addresses = state.addresses.filter((item) => item.id !== addrId);
              if (target.fromLegacy && !state.addresses.some((item) => item.fromLegacy)) {
                state.legacySaved = false;
              }
              if (state.activeDelivery && state.activeDelivery.addressId === addrId) {
                state.activeDelivery = null;
              }
              render();
              closeActiveDialog('addresses-heading');
              announce('Endereço excluído.');
            },
          })
        ),
      ],
    });
  }

  function openUseDialog(addrId, triggerKey) {
    const addr = state.addresses.find((item) => item.id === addrId);
    if (!addr) return;

    const alreadyExact = Boolean(
      state.activeDelivery &&
      state.activeDelivery.addressId === addr.id &&
      isSameAddress(state.activeDelivery, addr)
    );
    const hasDifferent = Boolean(state.activeDelivery && !alreadyExact);

    const nodes = [];
    if (hasDifferent) {
      nodes.push(
        el(
          'div',
          { className: 'dialog-preview dialog-preview--old' },
          el('small', { text: 'Entrega atual (será substituída)' }),
          el('strong', { text: state.activeDelivery.street + ', ' + state.activeDelivery.number }),
          formatAddressDetail(state.activeDelivery)
            ? el('span', { text: formatAddressDetail(state.activeDelivery) })
            : null,
          el('span', {
            text:
              state.activeDelivery.city +
              ', ' +
              state.activeDelivery.uf +
              ' · CEP ' +
              formatCep(state.activeDelivery.cep),
          })
        )
      );
    }

    nodes.push(
      el(
        'div',
        { className: 'dialog-preview' },
        el('strong', { text: addr.street + ', ' + addr.number }),
        formatAddressDetail(addr) ? el('span', { text: formatAddressDetail(addr) }) : null,
        el('span', { text: addr.city + ', ' + addr.uf }),
        el('span', { text: 'CEP ' + formatCep(addr.cep) })
      ),
      el('p', {
        className: 'dialog-note',
        text: alreadyExact
          ? 'Este endereço já está aplicado aos dados de entrega da sua lista. Nada será enviado.'
          : hasDifferent
            ? 'Substituir os dados de entrega atuais da sua lista por este endereço? Nada será enviado.'
            : 'Aplicar este endereço aos dados de entrega da sua lista atual? Nada será enviado.',
      }),
      el(
        'div',
        { className: 'dialog-actions' },
        el('button', {
          type: 'button',
          className: 'btn-secondary',
          text: 'Cancelar',
          onClick: () => closeActiveDialog(),
        }),
        el('button', {
          type: 'button',
          className: 'btn-primary',
          autofocus: true,
          text: alreadyExact ? 'Manter endereço' : 'Confirmar uso na lista',
          onClick: () => {
            const latest = state.addresses.find((item) => item.id === addrId);
            if (!latest) {
              closeActiveDialog('addresses-heading');
              return;
            }
            state.activeDelivery = {
              addressId: latest.id,
              cep: latest.cep,
              street: latest.street,
              number: latest.number,
              complement: latest.complement,
              neighborhood: latest.neighborhood,
              city: latest.city,
              uf: latest.uf,
            };
            render();
            closeActiveDialog('use-' + latest.id);
            announce('Endereço aplicado à entrega da sua lista.');
          },
        })
      )
    );

    openDialog({
      title: hasDifferent ? 'Substituir entrega da lista?' : 'Usar endereço na lista?',
      triggerKey,
      bodyNodes: nodes,
    });
  }

  function openLogoutDialog(triggerKey) {
    openDialog({
      title: 'Sair da conta?',
      triggerKey,
      bodyNodes: [
        el('p', {
          className: 'dialog-note',
          text: 'Suas 6 figurinhas continuam na lista. Ao sair, os dados de entrega são limpos e a conta é fechada.',
        }),
        el(
          'div',
          { className: 'dialog-actions' },
          el('button', {
            type: 'button',
            className: 'btn-secondary',
            autofocus: true,
            text: 'Cancelar',
            onClick: () => closeActiveDialog(),
          }),
          el('button', {
            type: 'button',
            className: 'btn-danger-solid',
            text: 'Sair',
            onClick: () => {
              state.activeDelivery = null;
              state.revealPhone = false;
              state.guestCodeRequested = false;
              state.mode = 'guest';
              render();
              closeActiveDialog('page-heading');
              announce('Você saiu da conta. A entrega foi limpa e as 6 figurinhas foram preservadas.');
            },
          })
        ),
      ],
    });
  }

  function renderHeaderActions() {
    if (!topbarActions) return;
    topbarActions.hidden = false;

    const listBtn = el(
      'button',
      {
        type: 'button',
        className: 'pill-list',
        'data-focus-key': 'open-list',
        'aria-label': 'Minha lista, ' + SAMPLE_ITEMS.length + ' figurinhas',
        onClick: () => openListDialog('open-list'),
      },
      createIcon('layers', 17),
      el('span', { text: 'Minha lista' }),
      el('span', { className: 'pill-count', text: String(SAMPLE_ITEMS.length) })
    );

    const actionsChildren = [listBtn];

    if (state.mode === 'account') {
      actionsChildren.push(
        el('span', { className: 'topbar-divider', 'aria-hidden': 'true' }),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-exit',
            'data-focus-key': 'logout',
            onClick: () => openLogoutDialog('logout'),
          },
          createIcon('logout', 17),
          el('span', { text: 'Sair' })
        )
      );
    } else if (state.mode === 'guest' || state.mode === 'guest-list') {
      actionsChildren.push(
        el('span', { className: 'topbar-divider', 'aria-hidden': 'true' }),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-exit',
            'data-focus-key': 'header-login',
            onClick: () => {
              if (state.mode === 'guest-list') {
                state.mode = 'guest';
                render();
                restoreFocus('guest-enter');
                announce('Tela de acesso simulado.');
              } else {
                const target = findFocusTarget('guest-enter');
                if (target) target.focus();
              }
            },
          },
          createIcon('login', 17),
          el('span', { text: 'Entrar' })
        )
      );
    }

    topbarActions.replaceChildren(...actionsChildren);
  }

  function renderHero() {
    const eyeBtn = el(
      'button',
      {
        type: 'button',
        className: 'hero-eye',
        'data-focus-key': 'toggle-phone',
        'aria-pressed': String(state.revealPhone),
        'aria-label': state.revealPhone ? 'Ocultar número fictício' : 'Revelar número fictício',
        onClick: () => {
          state.revealPhone = !state.revealPhone;
          render();
          requestAnimationFrame(() => {
            const btn = findFocusTarget('toggle-phone');
            if (btn) btn.focus();
          });
          announce(state.revealPhone ? 'Número fictício revelado.' : 'Número fictício ocultado.');
        },
      },
      createIcon(state.revealPhone ? 'eyeOff' : 'eye', 19)
    );

    const body = el(
      'div',
      { className: 'hero-body' },
      el('img', {
        className: 'hero-photo',
        src: '../../../src/escolher/hero-stadium.webp',
        alt: '',
      }),
      el('div', { className: 'hero-scrim', 'aria-hidden': 'true' }),
      el(
        'div',
        { className: 'hero-arcs', 'aria-hidden': 'true' },
        el('span', { className: 'hero-arc hero-arc--outer' }),
        el('span', { className: 'hero-arc hero-arc--inner' }),
        el('span', { className: 'hero-arc hero-arc--line' })
      ),
      el(
        'div',
        { className: 'hero-content' },
        el('h1', { className: 'hero-eyebrow', 'data-focus-key': 'page-heading', tabindex: '-1', text: 'MINHA CONTA' }),
        el('p', { className: 'hero-name', text: ACCOUNT_NAME }),
        el(
          'div',
          { className: 'hero-phone-row' },
          createIcon('smartphone', 19, 1.9, 'hero-phone-icon'),
          el('span', {
            className: 'hero-phone-text',
            text: state.revealPhone ? ACCOUNT_PHONE_FULL : ACCOUNT_PHONE_MASKED,
          }),
          eyeBtn
        )
      )
    );

    return el(
      'section',
      { className: 'hero', 'aria-label': 'Resumo da conta' },
      body,
      el('img', {
        className: 'hero-fan',
        src: 'cromos.svg',
        alt: '',
        width: 400,
        height: 250,
      }),
      el(
        'div',
        { className: 'hero-stub', 'aria-hidden': 'true' },
        el('span', { className: 'hero-barcode' })
      )
    );
  }

  function renderAddressCard(addr, index) {
    const isActive = Boolean(
      state.activeDelivery &&
      state.activeDelivery.addressId === addr.id &&
      isSameAddress(state.activeDelivery, addr)
    );
    const hasOutdatedDelivery = Boolean(
      !isActive && state.activeDelivery && state.activeDelivery.addressId === addr.id
    );
    const artFile = addr.art === 'predio' ? 'predio.svg' : 'casa.svg';
    const tiltClass = index % 2 === 0 ? 'postal-art--tilt-left' : 'postal-art--tilt-right';
    const detail = formatAddressDetail(addr);
    const labelBase = addr.street + ', ' + addr.number;

    return el(
      'article',
      { className: 'address-card' + (isActive ? ' is-active' : '') },
      el(
        'div',
        { className: 'address-card-body' },
        el('img', {
          className: 'postal-art ' + tiltClass,
          src: artFile,
          alt: '',
          width: 120,
          height: 132,
        }),
        el(
          'div',
          { className: 'address-info' },
          el('h3', { className: 'address-title', text: labelBase }),
          detail ? el('p', { className: 'address-line', text: detail }) : null,
          el('p', { className: 'address-line', text: addr.city + ', ' + addr.uf }),
          el('p', { className: 'address-line address-line--cep', text: 'CEP ' + formatCep(addr.cep) }),
          hasOutdatedDelivery
            ? el('p', {
                className: 'address-change',
                role: 'status',
                text: 'A lista ainda usa os dados anteriores. Confirme em “Usar na lista” para atualizar.',
              })
            : null
        )
      ),
      el(
        'div',
        { className: 'address-card-footer' },
        el(
          'div',
          { className: 'address-icon-actions' },
          el(
            'button',
            {
              type: 'button',
              className: 'btn-icon-action',
              'data-focus-key': 'edit-' + addr.id,
              'aria-label': 'Editar ' + labelBase,
              onClick: () => openAddressDialog({ editingId: addr.id, fromLegacy: false, triggerKey: 'edit-' + addr.id }),
            },
            createIcon('pencil', 16),
            el('span', { className: 'action-label', text: 'Editar' })
          ),
          el(
            'button',
            {
              type: 'button',
              className: 'btn-icon-action',
              'data-focus-key': 'delete-' + addr.id,
              'aria-label': 'Excluir ' + labelBase,
              onClick: () => openDeleteDialog(addr.id, 'delete-' + addr.id),
            },
            createIcon('trash', 16),
            el('span', { className: 'action-label', text: 'Excluir' })
          )
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-use' + (isActive ? ' is-active' : ''),
            'data-focus-key': 'use-' + addr.id,
            'aria-pressed': String(isActive),
            'aria-label': (isActive ? 'Em uso na lista: ' : 'Usar na lista: ') + labelBase,
            onClick: () => openUseDialog(addr.id, 'use-' + addr.id),
          },
          el('span', { text: isActive ? 'Em uso' : 'Usar na lista' }),
          createIcon(isActive ? 'check' : 'arrowRight', 16)
        )
      )
    );
  }

  function renderAddressesSection() {
    const atLimit = state.addresses.length >= MAX_ADDRESSES;

    const gridChildren = state.addresses.length
      ? state.addresses.map((addr, index) => renderAddressCard(addr, index))
      : [
          el(
            'div',
            { className: 'empty-card' },
            el('span', { className: 'empty-icon' }, createIcon('mapPin', 22)),
            el('h3', { text: 'Nenhum endereço salvo' }),
            el('p', { text: 'Cadastre um endereço para poder selecioná-lo na entrega da sua lista.' }),
            el(
              'button',
              {
                type: 'button',
                className: 'btn-add',
                'data-focus-key': 'empty-add',
                onClick: () => openAddressDialog({ editingId: null, fromLegacy: false, triggerKey: 'empty-add' }),
              },
              createIcon('plus', 18),
              el('span', { text: 'Adicionar endereço' })
            )
          ),
        ];

    const sectionNodes = [
      el(
        'div',
        { className: 'section-header' },
        el(
          'div',
          { className: 'section-title-group' },
          el('h2', { className: 'section-title', 'data-focus-key': 'addresses-heading', tabindex: '-1', text: 'Endereços' }),
          el('span', {
            className: 'section-count',
            'aria-label': state.addresses.length + (state.addresses.length === 1 ? ' endereço' : ' endereços'),
            text: String(state.addresses.length),
          })
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-add',
            'data-focus-key': 'add-address',
            hidden: state.addresses.length === 0,
            'aria-label': 'Adicionar endereço',
            disabled: atLimit,
            onClick: () => openAddressDialog({ editingId: null, fromLegacy: false, triggerKey: 'add-address' }),
          },
          createIcon('plus', 18),
          el('span', null, el('span', { text: 'Adicionar' }), el('span', { className: 'label-long', text: ' endereço' }))
        )
      ),
    ];

    if (atLimit) {
      sectionNodes.push(
        el('p', { className: 'addresses-limit-note', text: 'Limite de 20 endereços atingido nesta simulação.' })
      );
    }

    sectionNodes.push(el('div', { className: 'addresses-grid' }, ...gridChildren));

    if (!state.legacySaved) {
      sectionNodes.push(
        el(
          'aside',
          { className: 'legacy-banner', 'aria-label': 'Endereço da compra anterior' },
          el(
            'div',
            { className: 'legacy-main' },
            el('span', { className: 'legacy-icon' }, createIcon('history', 20)),
            el(
              'div',
              { className: 'legacy-text' },
              el('strong', { text: 'Endereço da compra anterior' }),
              el('span', { text: LEGACY_ADDRESS.maskedLine })
            )
          ),
          el(
            'button',
            {
              type: 'button',
              className: 'btn-review',
              'data-focus-key': 'review-legacy',
              disabled: atLimit,
              onClick: () => openAddressDialog({ editingId: null, fromLegacy: true, triggerKey: 'review-legacy' }),
            },
            el('span', { text: 'Revisar endereço' }),
            createIcon('chevronRight', 18)
          )
        )
      );
    }

    return el('section', { className: 'addresses-section', 'aria-label': 'Endereços salvos' }, ...sectionNodes);
  }

  function renderGuestView() {
    return el(
      'section',
      { className: 'state-card', 'aria-labelledby': 'guest-title' },
      el('p', { className: 'state-eyebrow', text: 'Modo visitante' }),
      el('h1', { id: 'guest-title', 'data-focus-key': 'page-heading', tabindex: '-1', text: 'Acesso à conta' }),
      el('p', {
        text: 'Você saiu da conta. Suas 6 figurinhas continuam preservadas na lista e os dados de entrega foram limpos.',
      }),
      el(
        'div',
        { className: 'state-notice' },
        'Solicitar um código registra apenas o pedido — não é envio automático e depende da conferência manual do atendimento. Nesta simulação não pedimos dados reais.'
      ),
      state.guestCodeRequested
        ? el(
            'div',
            { className: 'state-notice state-notice--status', role: 'status' },
            'Solicitação de código registrada na simulação (nenhuma mensagem foi enviada). Use o botão abaixo para simular o código recebido.'
          )
        : null,
      el(
        'div',
        { className: 'state-actions' },
        el(
          'button',
          {
            type: 'button',
            className: 'btn-primary',
            'data-focus-key': 'guest-enter',
            onClick: () => {
              state.guestCodeRequested = false;
              state.mode = 'account';
              render();
              restoreFocus('page-heading');
              announce('Conta fictícia acessada com código simulado.');
            },
          },
          createIcon('check', 18),
          el('span', { text: 'Simular código recebido e entrar' })
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-secondary',
            'data-focus-key': 'guest-continue',
            onClick: () => {
              state.mode = 'guest-list';
              render();
              restoreFocus('page-heading');
              announce('Continuando sem entrar. Exibindo sua lista de 6 figurinhas.');
            },
          },
          createIcon('layers', 18),
          el('span', { text: 'Continuar sem entrar' })
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-ghost',
            'data-focus-key': 'guest-request',
            disabled: state.guestCodeRequested,
            onClick: () => {
              state.guestCodeRequested = true;
              render();
              restoreFocus('guest-enter');
              announce('Código solicitado na simulação. Solicitação não é envio e depende do atendimento.');
            },
          },
          el('span', { text: state.guestCodeRequested ? 'Código solicitado' : 'Simular solicitação de código' })
        )
      )
    );
  }

  function renderGuestListView() {
    return el(
      'section',
      { className: 'state-card', 'aria-labelledby': 'guest-list-title' },
      el('p', { className: 'state-eyebrow', text: 'Visitante · Sem conta vinculada' }),
      el('h1', {
        id: 'guest-list-title',
        'data-focus-key': 'page-heading',
        tabindex: '-1',
        text: 'Minha lista (' + SAMPLE_ITEMS.length + ' figurinhas)',
      }),
      el('p', {
        text: SAMPLE_EDITION + ' · Você optou por continuar sem entrar. Nenhum endereço de entrega está vinculado.',
      }),
      el(
        'ul',
        { className: 'sticker-list' },
        ...SAMPLE_ITEMS.map((item) => el('li', { text: item }))
      ),
      el(
        'div',
        { className: 'list-delivery-box' },
        el('strong', { text: 'Entrega selecionada' }),
        el('p', { text: 'Nenhum endereço definido (modo visitante).' })
      ),
      el(
        'div',
        { className: 'state-actions' },
        el(
          'button',
          {
            type: 'button',
            className: 'btn-secondary',
            'data-focus-key': 'guest-back',
            onClick: () => {
              state.mode = 'guest';
              render();
              restoreFocus('guest-continue');
              announce('Voltou para o acesso simulado à conta.');
            },
          },
          createIcon('arrowLeft', 18),
          el('span', { text: 'Voltar ao acesso à conta' })
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-primary',
            'data-focus-key': 'guest-direct-enter',
            onClick: () => {
              state.guestCodeRequested = false;
              state.mode = 'account';
              render();
              restoreFocus('page-heading');
              announce('Conta fictícia acessada com código simulado.');
            },
          },
          createIcon('login', 18),
          el('span', { text: 'Simular código recebido e entrar' })
        )
      )
    );
  }

  function renderErrorView() {
    return el(
      'section',
      { className: 'state-card', 'aria-labelledby': 'error-title' },
      el('p', { className: 'state-eyebrow', text: 'Simulação de falha' }),
      el('h1', { id: 'error-title', 'data-focus-key': 'page-heading', tabindex: '-1', text: 'Conta indisponível' }),
      el(
        'div',
        { className: 'state-notice state-notice--error', role: 'alert' },
        'Não foi possível carregar os dados da conta agora. Sua lista de 6 figurinhas continua disponível normalmente.'
      ),
      el(
        'div',
        { className: 'state-actions' },
        el(
          'button',
          {
            type: 'button',
            className: 'btn-primary',
            'data-focus-key': 'retry',
            onClick: () => {
              state.mode = 'account';
              render();
              restoreFocus('page-heading');
              announce('Conta fictícia carregada.');
            },
          },
          createIcon('refresh', 18),
          el('span', { text: 'Tentar novamente' })
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'btn-secondary',
            'data-focus-key': 'error-list',
            onClick: () => openListDialog('error-list'),
          },
          createIcon('layers', 18),
          el('span', { text: 'Ver minha lista' })
        )
      )
    );
  }

  function renderFooter() {
    return el(
      'footer',
      { className: 'page-footer' },
      createIcon('lock', 14, 1.8),
      'Protótipo com dados fictícios. Nada é salvo ou enviado.'
    );
  }

  function render() {
    renderHeaderActions();

    const mainNodes = [];
    if (state.mode === 'account') {
      mainNodes.push(renderHero(), renderAddressesSection());
    } else if (state.mode === 'guest') {
      mainNodes.push(renderGuestView());
    } else if (state.mode === 'guest-list') {
      mainNodes.push(renderGuestListView());
    } else {
      mainNodes.push(renderErrorView());
    }
    mainNodes.push(renderFooter());

    app.replaceChildren(...mainNodes);
  }

  render();
})();
