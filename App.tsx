import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import * as FS from 'expo-file-system/legacy';

const R = { arka: '#030b14', cyan: '#00e5ff', mavi: '#1e90ff', soluk: '#0a2a3d', yazi: '#bfefff' };
const g: any = globalThis as any;
const SISTEM = 'Senin adın JARVIS. Telefonda çevrimdışı çalışan bir yapay zekâ asistanısın. JARVIS sensin, kullanıcı değil; kullanıcıya JARVIS diye hitap etme. Her zaman kısa ve düzgün Türkçe cevap ver.';
let dinleyici: ((m: string) => void) | null = null;
const bekleyen: string[] = [];
function hataBildir(m: string) {
  bekleyen.push(m);
  if (dinleyici) dinleyici(m);
}
try {
  g.ErrorUtils?.setGlobalHandler((e: any) => hataBildir(String(e?.stack || e)));
} catch {}

const boyutKodu = (ad: string) => ad.replace('Qwen 3.5 ', '');
const dosyaAdi = (ad: string) => `Qwen_Qwen3.5-${boyutKodu(ad)}-Q4_K_M.gguf`;
const modelUrl = (ad: string) =>
  `https://huggingface.co/bartowski/Qwen_Qwen3.5-${boyutKodu(ad)}-GGUF/resolve/main/${dosyaAdi(ad)}`;
function temizle(t: string) {
  const x = t.replace(/<think>[\s\S]*?<\/think>/g, '');
  if (x.includes('<think>')) return 'Düşünüyorum...';
  return x.trim();
}

function Halka({ boyut, sure, ters, renk }: { boyut: number; sure: number; ters?: boolean; renk: string }) {
  const d = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(d, { toValue: 1, duration: sure, easing: Easing.linear, useNativeDriver: true }),
    ).start();
  }, [d, sure]);
  const donus = d.interpolate({ inputRange: [0, 1], outputRange: ters ? ['360deg', '0deg'] : ['0deg', '360deg'] });
  return (
    <Animated.View
      style={{
        position: 'absolute', width: boyut, height: boyut, borderRadius: boyut / 2,
        borderWidth: 3, borderColor: renk, borderTopColor: 'transparent', transform: [{ rotate: donus }],
      }}
    />
  );
}

function Gosterge({ etiket, deger, yuzde }: { etiket: string; deger: string; yuzde: number }) {
  return (
    <View style={s.gosterge}>
      <View style={s.gostergeUst}>
        <Text style={s.etiket}>{etiket}</Text>
        <Text style={s.deger}>{deger}</Text>
      </View>
      <View style={s.cubukArka}>
        <View style={[s.cubukOn, { width: `${Math.min(100, Math.max(0, yuzde))}%` }]} />
      </View>
    </View>
  );
}

function Panel() {
  const [p, setP] = useState<any>(null);
  const [m, setM] = useState<any>(null);
  const [hatalar, setHatalar] = useState<string[]>([]);
  const [asama, setAsama] = useState('analiz');
  const [yuzde, setYuzde] = useState(0);
  const [mesajlar, setMesajlar] = useState<any[]>([]);
  const [girdi, setGirdi] = useState('');
  const [uretiyor, setUretiyor] = useState(false);
  const nabiz = useRef(new Animated.Value(1)).current;
  const ctxRef = useRef<any>(null);
  const dlRef = useRef<any>(null);
  const iptalRef = useRef(false);
  const listeRef = useRef<any>(null);

  const dizin = () => (FS.documentDirectory || '') + 'models/';
  const yolu = (ad: string) => dizin() + dosyaAdi(ad);

  useEffect(() => {
    setHatalar([...bekleyen]);
    dinleyici = (x) => setHatalar((o) => [...o, x]);
    Animated.loop(
      Animated.sequence([
        Animated.timing(nabiz, { toValue: 1.15, duration: 900, useNativeDriver: true }),
        Animated.timing(nabiz, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    ).start();
    (async () => {
      try {
        const mod = require('./deviceProfile');
        const x = await mod.cihazProfiliOlustur();
        const sec = mod.modelSec(x);
        setP(x);
        setM(sec);
        if (sec.yeterliYer === false) { setAsama('yetersiz'); return; }
        const bilgi: any = await FS.getInfoAsync(yolu(sec.ad));
        setAsama(bilgi.exists && bilgi.size > 100000000 ? 'hazir' : 'indir');
      } catch (e) {
        hataBildir('Başlangıç: ' + String(e));
      }
    })();
    return () => { dinleyici = null; };
  }, [nabiz]);

  async function indir() {
    if (!m) return;
    iptalRef.current = false;
    let uyanik: any = null;
    try { uyanik = require('expo-keep-awake'); await uyanik.activateKeepAwakeAsync(); } catch {}
    try {
      await FS.makeDirectoryAsync(dizin(), { intermediates: true }).catch(() => {});
      const gecici = yolu(m.ad) + '.part';
      setAsama('indiriliyor');
      let tamam = false;
      for (let deneme = 0; deneme < 30 && !tamam; deneme++) {
        if (iptalRef.current) return;
        try {
          const bilgi: any = await FS.getInfoAsync(gecici);
          const baslangic = bilgi.exists ? bilgi.size : 0;
          const dl = FS.createDownloadResumable(
            modelUrl(m.ad),
            gecici,
            {},
            (d: any) => {
              if (d.totalBytesExpectedToWrite > 0) setYuzde(d.totalBytesWritten / d.totalBytesExpectedToWrite);
            },
            baslangic > 0 ? String(baslangic) : undefined,
          );
          dlRef.current = dl;
          const r: any = await dl.downloadAsync();
          if (!r) { setAsama('indir'); return; }
          if (r.status && r.status >= 400 && r.status !== 416) throw new Error('Sunucu kodu: ' + r.status);
          tamam = true;
        } catch (e) {
          if (iptalRef.current) return;
          hataBildir(`Bağlantı koptu, devam ediliyor (${deneme + 1}): ` + String(e));
          await new Promise((res) => setTimeout(res, 3000));
        }
      }
      if (!tamam) { setAsama('indir'); return; }
      const son: any = await FS.getInfoAsync(gecici);
      if (!son.exists || son.size < m.boyutGB * 1024 ** 3 * 0.7) {
        hataBildir('İndirilen dosya eksik görünüyor, tekrar dene.');
        setAsama('indir');
        return;
      }
      await FS.moveAsync({ from: gecici, to: yolu(m.ad) });
      setAsama('hazir');
    } catch (e) {
      hataBildir('İndirme: ' + String(e));
      setAsama('indir');
    } finally {
      try { uyanik?.deactivateKeepAwake(); } catch {}
    }
  }

  async function iptal() {
    iptalRef.current = true;
    try {
      await dlRef.current?.cancelAsync();
      await FS.deleteAsync(yolu(m.ad) + '.part', { idempotent: true });
    } catch {}
    setAsama('indir');
  }

  async function baslat() {
    setAsama('yukleniyor');
    try {
      const { initLlama } = require('llama.rn');
      ctxRef.current = await initLlama({
        model: yolu(m.ad).replace('file://', ''),
        n_ctx: 2048,
        n_gpu_layers: 0,
      });
      setAsama('sohbet');
    } catch (e) {
      hataBildir('Model yükleme: ' + String(e));
      setAsama('hazir');
    }
  }

  async function gonder() {
    const metin = girdi.trim();
    if (!metin || uretiyor || !ctxRef.current) return;
    const gecmis = [...mesajlar, { role: 'user', content: metin }];
    setMesajlar([...gecmis, { role: 'assistant', content: '' }]);
    setGirdi('');
    setUretiyor(true);
    let cevap = '';
    try {
      await ctxRef.current.completion(
        {
          messages: [{ role: 'system', content: SISTEM }, ...gecmis.slice(-8)],
          n_predict: 400,
          temperature: 0.7,
          top_p: 0.9,
          enable_thinking: false,
          stop: ['<|im_end|>'],
        },
        (d: any) => {
          cevap += d.token;
          setMesajlar((o) => {
            const k = [...o];
            k[k.length - 1] = { role: 'assistant', content: cevap };
            return k;
          });
        },
      );
    } catch (e) {
      hataBildir('Sohbet: ' + String(e));
    }
    setUretiyor(false);
  }

  const sohbet = asama === 'sohbet';
  return (
    <KeyboardAvoidingView style={s.kap} behavior="padding">
      <StatusBar barStyle="light-content" backgroundColor={R.arka} />
      <Text style={s.baslik}>J.A.R.V.I.S</Text>
      <Text style={s.alt}>YEREL YAPAY ZEKÂ • ÇEVRİMDIŞI</Text>
      <View style={[s.merkez, sohbet && s.merkezKucuk]}>
        <View style={sohbet ? { transform: [{ scale: 0.4 }] } : undefined}>
          <View style={s.halkaAlan}>
            <Halka boyut={240} sure={uretiyor ? 5000 : 14000} renk={R.mavi} />
            <Halka boyut={190} sure={uretiyor ? 3500 : 9000} ters renk={R.cyan} />
            <Halka boyut={140} sure={uretiyor ? 2500 : 6000} renk={R.mavi} />
            <Animated.View style={[s.cekirdek, { transform: [{ scale: nabiz }] }]} />
          </View>
        </View>
      </View>

      {!sohbet && (
        <View style={s.panel}>
          <Text style={s.panelBaslik}>SİSTEM DURUMU</Text>
          {p ? (
            <>
              <Gosterge etiket="RAM" deger={`${p.ramGB.toFixed(1)} GB`} yuzde={(p.ramGB / 16) * 100} />
              <Gosterge
                etiket="DEPOLAMA (BOŞ)"
                deger={`${p.bosDepoGB.toFixed(0)} / ${p.toplamDepoGB.toFixed(0)} GB`}
                yuzde={(p.bosDepoGB / p.toplamDepoGB) * 100}
              />
              <Text style={s.model}>Seçilen model: {m?.ad}</Text>
              <Text style={s.not}>İndirme boyutu ≈ {m?.boyutGB} GB</Text>
            </>
          ) : (
            <Text style={s.not}>Cihaz analiz ediliyor...</Text>
          )}
          {asama === 'yetersiz' && <Text style={s.hata}>Depolamada yer aç ve uygulamayı yeniden aç.</Text>}
          {asama === 'indir' && (
            <Pressable style={s.dugme} onPress={indir}>
              <Text style={s.dugmeYazi}>MODELİ İNDİR (bir kez, internet gerekir)</Text>
            </Pressable>
          )}
          {asama === 'indiriliyor' && (
            <>
              <Gosterge etiket="İNDİRİLİYOR" deger={`%${Math.round(yuzde * 100)}`} yuzde={yuzde * 100} />
              <Text style={s.not}>Uygulamadan çıkma, ekran açık kalsın.</Text>
              <Pressable style={s.dugme} onPress={iptal}>
                <Text style={s.dugmeYazi}>İPTAL</Text>
              </Pressable>
            </>
          )}
          {asama === 'hazir' && (
            <Pressable style={s.dugme} onPress={baslat}>
              <Text style={s.dugmeYazi}>JARVİS'İ BAŞLAT</Text>
            </Pressable>
          )}
          {asama === 'yukleniyor' && <Text style={s.not}>Model belleğe yükleniyor...</Text>}
        </View>
      )}

      {sohbet && (
        <>
          <ScrollView
            style={s.liste}
            ref={listeRef}
            onContentSizeChange={() => listeRef.current?.scrollToEnd({ animated: true })}
          >
            {mesajlar.map((x, i) => (
              <View key={i} style={[s.balon, x.role === 'user' ? s.kullanici : s.jarvis]}>
                <Text style={s.balonYazi}>{x.role === 'user' ? x.content : temizle(x.content) || '...'}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={s.girisSatir}>
            <TextInput
              style={s.girdi}
              value={girdi}
              onChangeText={setGirdi}
              placeholder="JARVİS'e yaz..."
              placeholderTextColor="#4a7a90"
              onSubmitEditing={gonder}
            />
            {uretiyor ? (
              <Pressable style={s.gonder} onPress={() => ctxRef.current?.stopCompletion?.()}>
                <Text style={s.dugmeYazi}>DUR</Text>
              </Pressable>
            ) : (
              <Pressable style={s.gonder} onPress={gonder}>
                <Text style={s.dugmeYazi}>GÖNDER</Text>
              </Pressable>
            )}
          </View>
        </>
      )}

      {hatalar.length > 0 && (
        <ScrollView style={s.hataKutu}>
          {hatalar.map((h, i) => (
            <Text key={i} style={s.hata}>{h}</Text>
          ))}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

class Sinir extends React.Component<{ children: React.ReactNode }, { h: string | null }> {
  state = { h: null as string | null };
  static getDerivedStateFromError(e: any) {
    return { h: String(e?.stack || e) };
  }
  render() {
    if (this.state.h) {
      return (
        <ScrollView style={s.kap}>
          <Text style={[s.hata, { marginTop: 60 }]}>{this.state.h}</Text>
        </ScrollView>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <Sinir>
      <Panel />
    </Sinir>
  );
}

const s = StyleSheet.create({
  kap: { flex: 1, backgroundColor: R.arka, alignItems: 'center', paddingTop: 50 },
  baslik: { color: R.cyan, fontSize: 30, fontWeight: '800', letterSpacing: 6 },
  alt: { color: R.mavi, fontSize: 11, letterSpacing: 3, marginTop: 4 },
  merkez: { height: 260, width: 260, alignItems: 'center', justifyContent: 'center', marginVertical: 24 },
  merkezKucuk: { height: 110, marginVertical: 4 },
  halkaAlan: { height: 260, width: 260, alignItems: 'center', justifyContent: 'center' },
  cekirdek: { width: 70, height: 70, borderRadius: 35, backgroundColor: R.cyan, opacity: 0.85 },
  panel: { width: '90%', backgroundColor: R.soluk, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: R.mavi },
  panelBaslik: { color: R.cyan, fontSize: 12, letterSpacing: 3, marginBottom: 12 },
  gosterge: { marginBottom: 12 },
  gostergeUst: { flexDirection: 'row', justifyContent: 'space-between' },
  etiket: { color: R.yazi, fontSize: 12 },
  deger: { color: R.cyan, fontSize: 12 },
  cubukArka: { height: 6, backgroundColor: R.arka, borderRadius: 3, marginTop: 4 },
  cubukOn: { height: 6, backgroundColor: R.cyan, borderRadius: 3 },
  model: { color: R.yazi, fontSize: 15, fontWeight: '700', marginTop: 4 },
  not: { color: R.yazi, fontSize: 12, opacity: 0.7, marginTop: 2 },
  dugme: { marginTop: 14, backgroundColor: R.mavi, borderRadius: 12, padding: 14, alignItems: 'center' },
  dugmeYazi: { color: '#fff', fontWeight: '800', letterSpacing: 1 },
  liste: { width: '92%', flex: 1, marginTop: 8 },
  balon: { maxWidth: '85%', borderRadius: 14, padding: 10, marginBottom: 8 },
  kullanici: { alignSelf: 'flex-end', backgroundColor: R.mavi },
  jarvis: { alignSelf: 'flex-start', backgroundColor: R.soluk, borderWidth: 1, borderColor: R.cyan },
  balonYazi: { color: '#fff', fontSize: 15 },
  girisSatir: { width: '92%', flexDirection: 'row', marginVertical: 10 },
  girdi: { flex: 1, backgroundColor: R.soluk, color: '#fff', borderRadius: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: R.mavi },
  gonder: { marginLeft: 8, backgroundColor: R.mavi, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' },
  hataKutu: { width: '90%', maxHeight: 160, marginTop: 12 },
  hata: { color: '#ff6b6b', fontSize: 11 },
});
