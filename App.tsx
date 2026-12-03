import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';

const R = { arka: '#030b14', cyan: '#00e5ff', mavi: '#1e90ff', soluk: '#0a2a3d', yazi: '#bfefff' };
const g: any = globalThis as any;

let dinleyici: ((m: string) => void) | null = null;
const bekleyen: string[] = [];
function hataBildir(m: string) {
  bekleyen.push(m);
  if (dinleyici) dinleyici(m);
}
try {
  g.ErrorUtils?.setGlobalHandler((e: any) => hataBildir(String(e?.stack || e)));
} catch {}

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
  const nabiz = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setHatalar([...bekleyen]);
    dinleyici = (x) => setHatalar((o) => [...o, x]);
    Animated.loop(
      Animated.sequence([
        Animated.timing(nabiz, { toValue: 1.15, duration: 900, useNativeDriver: true }),
        Animated.timing(nabiz, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    ).start();
    try {
      const mod = require('./deviceProfile');
      mod
        .cihazProfiliOlustur()
        .then((x: any) => { setP(x); setM(mod.modelSec(x)); })
        .catch((e: any) => hataBildir('Cihaz analizi: ' + String(e)));
    } catch (e) {
      hataBildir('Modül: ' + String(e));
    }
    return () => { dinleyici = null; };
  }, [nabiz]);

  return (
    <View style={s.kap}>
      <StatusBar barStyle="light-content" backgroundColor={R.arka} />
      <Text style={s.baslik}>J.A.R.V.I.S</Text>
      <Text style={s.alt}>YEREL YAPAY ZEKÂ • ÇEVRİMDIŞI</Text>
      <View style={s.merkez}>
        <Halka boyut={240} sure={14000} renk={R.mavi} />
        <Halka boyut={190} sure={9000} ters renk={R.cyan} />
        <Halka boyut={140} sure={6000} renk={R.mavi} />
        <Animated.View style={[s.cekirdek, { transform: [{ scale: nabiz }] }]} />
      </View>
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
      </View>
      {hatalar.length > 0 && (
        <ScrollView style={s.hataKutu}>
          {hatalar.map((h, i) => (
            <Text key={i} style={s.hata}>{h}</Text>
          ))}
        </ScrollView>
      )}
    </View>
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
  hataKutu: { width: '90%', maxHeight: 160, marginTop: 12 },
  hata: { color: '#ff6b6b', fontSize: 11 },
});
