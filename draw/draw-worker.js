/* 포즈팝 드로잉 테스트용 Cloudflare Worker
 * 사진 1장을 받아 Workers AI(FLUX.2 klein)로 일러스트로 다시 그려서 돌려줍니다.
 * 대시보드: Settings → Bindings → Workers AI, 변수 이름 "AI" 로 연결해야 동작합니다.
 * 무료 범위(하루 10,000 뉴런)를 넘으면 그날은 오류가 납니다 (요금은 나가지 않음, 무료 플랜 기준).
 */
const MODEL = '@cf/black-forest-labs/flux-2-klein-4b';

const STYLES = {
  line: 'Redraw the people in image 0 as a clean hand-drawn digital illustration in a cute Korean couple-drawing style: '
    + 'simple confident black outlines, flat soft colors, rosy blush on the cheeks, small dot eyes with gentle expressions, '
    + 'plain pastel solid-color background. Keep the same people, hairstyles, glasses, clothing, poses and framing as the photo. '
    + 'No text, no photo realism.',
  watercolor: 'Redraw the people in image 0 as a soft watercolor illustration with light pencil lines, gentle pastel washes, '
    + 'rosy cheeks, simple clean background. Keep the same people, hairstyles, glasses, clothing, poses and framing. No text.',
  comic: 'Redraw the people in image 0 as a cheerful cartoon character illustration with bold clean outlines, bright flat colors, '
    + 'big friendly eyes and a simple solid background. Keep the same people, hairstyles, glasses, clothing, poses and framing. No text.',
};

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, 'content-type': 'application/json' } });

async function runModel(env, image, prompt, withSize) {
  const form = new FormData();
  form.append('input_image_0', image);
  form.append('prompt', prompt);
  if (withSize) { form.append('width', '768'); form.append('height', '576'); }   // 컷 비율 4:3
  const packed = new Response(form);
  return env.AI.run(MODEL, { multipart: { body: packed.body, contentType: packed.headers.get('content-type') } });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return json({ ok: true, message: 'PosePop draw test is running.' });
    if (!env.AI) return json({ error: 'Workers AI 연결(바인딩 이름 AI)이 없어요.' }, 500);
    try {
      const inForm = await request.formData();
      const image = inForm.get('image');
      if (!image || typeof image === 'string') return json({ error: '사진이 없어요.' }, 400);
      if (image.size > 1_500_000) return json({ error: '사진이 너무 커요.' }, 413);
      const style = STYLES[inForm.get('style')] ? inForm.get('style') : 'line';
      const started = Date.now();
      let out;
      try { out = await runModel(env, image, STYLES[style], true); }
      catch (e) { out = await runModel(env, image, STYLES[style], false); }   // 크기 지정이 안 되는 경우 대비
      if (!out || !out.image) return json({ error: '그림을 받지 못했어요.', detail: out }, 502);
      return json({ image: out.image, ms: Date.now() - started, model: MODEL, style });
    } catch (e) {
      return json({ error: String((e && e.message) || e) }, 500);
    }
  },
};
