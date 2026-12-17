import { PICKUP_ID, PICKUP_SERVICE } from '../../../src/escolher/pickup';
import { z } from 'zod';

const DEFAULT_SHIPPING_OPTIONS = [
  {
    id: PICKUP_ID,
    name: "Retirada em Balcão",
    service: PICKUP_SERVICE,
    price: 0.0,
    formattedPrice: "Grátis",
    deliveryDays: 0,
    description: "Retirada física no balcão da Arena Cards (São Paulo/SP)",
  },
  {
    id: "carta_registrada",
    name: "Carta Registrada",
    service: "CORREIOS_CR",
    price: 14.9,
    formattedPrice: "R$ 14,90",
    deliveryDays: 7,
    description: "Envio econômico com código de rastreamento simples",
  },
  {
    id: "mini_envios",
    name: "Mini Envios / PAC Mini",
    service: "CORREIOS_MINI",
    price: 19.9,
    formattedPrice: "R$ 19,90",
    deliveryDays: 5,
    description: "Caixa compacta protegida com plástico bolha e rastreio",
  },
  {
    id: "sedex",
    name: "Sedex Expresso",
    service: "CORREIOS_SEDEX",
    price: 32.9,
    formattedPrice: "R$ 32,90",
    deliveryDays: 2,
    description: "Entrega expressa prioritária em 1 a 2 dias úteis",
  },
];

const input = z.object({
  toCep: z.string().transform(cep => cep.replace(/\D/g, '')).pipe(z.string().length(8)),
  quantity: z.coerce.number().default(1),
});
const service = z.object({
  id: z.union([z.number(), z.string()]), name: z.string(),
  company: z.object({ name: z.string() }).nullish(),
  price: z.union([z.number(), z.string().trim().min(1)]).transform(Number).pipe(z.number().nonnegative()),
  delivery_time: z.coerce.number().nullish(),
});

function estimate(fromCep: string, toCep: string, weight: number) {
    const isSameState = fromCep.slice(0, 2) === toCep.slice(0, 2);
    const weightFactor = weight * 5;

    const miniPrice = Number((9.8 + (isSameState ? 0 : 3.5) + weightFactor).toFixed(2));
    const miniDays = isSameState ? 4 : 7;

    const pacPrice = Number((16.5 + (isSameState ? 0 : 7.2) + weightFactor * 1.5).toFixed(2));
    const pacDays = isSameState ? 3 : 6;

    const sedexPrice = Number((23.9 + (isSameState ? 0 : 14.5) + weightFactor * 2.0).toFixed(2));
    const sedexDays = isSameState ? 1 : 2;

    return [
      {id:17, name:'Mini Envios', price:miniPrice, delivery_time:miniDays},
      {id:2, name:'PAC', price:pacPrice, delivery_time:pacDays},
      {id:1, name:'SEDEX', price:sedexPrice, delivery_time:sedexDays},
    ];
}

export async function quote(raw: unknown, token?: string) {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return Response.json({error:'CEP ou quantidade inválidos.'}, {status:400});
  const {toCep: cep, quantity} = parsed.data;
  const weight = Math.min(0.5, Math.max(0.05, (Math.max(1, quantity) * 2) / 1000));
  const origin = '03758030';
  let fallback = true;
  let services: z.infer<typeof service>[] = estimate(origin, cep, weight);
  if (token) {
    try {
      const response = await fetch('https://api.superfrete.com/api/v0/calculator', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
          Accept: 'application/json', 'User-Agent': process.env.AC_SUPERFRETE_AGENT || 'ArenaCards/1.0' },
        body: JSON.stringify({
          from:{postal_code:origin}, to:{postal_code:cep}, services:'1,2,3,17,31',
          options:{own_hand:false,receipt:false,insurance_value:0,use_insurance_value:false},
          package:{height:2,width:11,length:16,weight},
        }),
      });
      if (!response.ok) throw new Error('Frete indisponível');
      const data = await response.json();
      if (Array.isArray(data) && !data.length)
        return Response.json({success:true, cep, options:DEFAULT_SHIPPING_OPTIONS, fallback:true});
      services = z.array(service).min(1).parse(data.filter((s: {error?: unknown}) => !s.error));
      fallback = false;
    } catch {
      console.warn('SuperFrete indisponível; usando estimativa local.');
    }
  }
  const options = services.filter(s => s.delivery_time != null && Number.isInteger(s.delivery_time) &&
    s.delivery_time > 0 && s.delivery_time <= 180 && String(s.id) !== PICKUP_ID).map(s => ({
    id:String(s.id), name:s.name, service:s.company?.name || 'Correios', price:s.price,
    formattedPrice:s.price.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),
    deliveryDays:s.delivery_time!,
    description:s.name+' via '+(s.company?.name || 'Correios')+' ('+s.delivery_time+' dias úteis)',
  }));
  options.unshift(DEFAULT_SHIPPING_OPTIONS[0]);
  return Response.json({success:true, cep, options, ...(fallback && {fallback})});
}
