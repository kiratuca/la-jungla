// Rep una foto, comprova que hi ha una sessió iniciada i pregunta a Pl@ntNet.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { apikey: req.headers.get('apikey') ?? '', Authorization: req.headers.get('Authorization') ?? '' },
  });
  if (!user.ok) return reply({ error: 'Cal iniciar sessió' }, 401);
  const key = Deno.env.get('PLANTNET_API_KEY');
  if (!key) return reply({ error: 'Falta la clau de Pl@ntNet' }, 500);
  const photo = (await req.formData()).get('photo');
  if (!(photo instanceof File) || photo.size > 5_000_000) return reply({ error: 'Foto no vàlida' }, 400);
  const form = new FormData();
  form.append('images', photo, 'planta.jpg');
  form.append('organs', 'auto');
  const res = await fetch(`https://my-api.plantnet.org/v2/identify/all?lang=es&nb-results=3&api-key=${key}`, { method: 'POST', body: form });
  if (res.status === 404) return reply({ results: [] });
  if (!res.ok) return reply({ error: `Pl@ntNet ha respost ${res.status}` }, 502);
  const data = await res.json();
  return reply({
    results: (data.results ?? []).slice(0, 3).map((r: any) => ({
      species: r.species.scientificNameWithoutAuthor,
      common: r.species.commonNames?.[0] ?? '',
      score: Math.round(r.score * 100),
    })),
  });
});
