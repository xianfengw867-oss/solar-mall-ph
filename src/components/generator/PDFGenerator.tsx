// /src/components/generator/PDFGenerator.tsx
"use client";

import dynamic from 'next/dynamic';
import React from "react";
import type { GeneratorStore, BOMItem } from "@/types/generator";

interface PDFGeneratorProps {
  store: GeneratorStore;
}

// Dynamic imports for all @react-pdf/renderer components
const Document = dynamic(
  () => import('@react-pdf/renderer').then((mod) => ({ default: mod.Document })),
  { ssr: false }
);

const Page = dynamic(
  () => import('@react-pdf/renderer').then((mod) => ({ default: mod.Page })),
  { ssr: false }
);

const Text = dynamic(
  () => import('@react-pdf/renderer').then((mod) => ({ default: mod.Text })),
  { ssr: false }
);

const View = dynamic(
  () => import('@react-pdf/renderer').then((mod) => ({ default: mod.View })),
  { ssr: false }
);

const StyleSheet = dynamic(
  () => import('@react-pdf/renderer').then((mod) => ({ default: mod.StyleSheet })),
  { ssr: false }
);

const Font = dynamic(
  () => import('@react-pdf/renderer').then((mod) => ({ default: mod.Font })),
  { ssr: false }
);

const Image = dynamic(
  () => import('@react-pdf/renderer').then((mod) => ({ default: mod.Image })),
  { ssr: false }
);

const Link = dynamic(
  () => import('@react-pdf/renderer').then((mod) => ({ default: mod.Link })),
  { ssr: false }
);

const styles = StyleSheet.create({
  page: { flexDirection: "column", backgroundColor: "#FFFFFF", padding: 30, fontSize: 10 },
  section: { marginBottom: 15 },
  h1: { fontSize: 24, marginBottom: 10, fontFamily: "Oswald", color: "#F97316" },
  h2: { fontSize: 18, marginBottom: 8, fontFamily: "Oswald" },
  text: { marginBottom: 4, color: "#374151" },
  textBold: { fontFamily: "Oswald" },
  table: { display: "flex", width: "auto", borderStyle: "solid", borderWidth: 1, borderRightWidth: 0, borderBottomWidth: 0 },
  tableRow: { margin: "auto", flexDirection: "row" },
  tableColHeader: { width: "30%", borderStyle: "solid", borderWidth: 1, borderLeftWidth: 0, borderTopWidth: 0, backgroundColor: "#E4E4E4", padding: 5, fontFamily: "Oswald" },
  tableCol: { width: "30%", borderStyle: "solid", borderWidth: 1, borderLeftWidth: 0, borderTopWidth: 0, padding: 5 },
  qrCodeSection: { flexDirection: "row", flexWrap: "wrap", marginTop: 15 },
  qrCodeItem: { flexDirection: "column", alignItems: "center", width: "33%", padding: 10 },
  qrCode: { width: 80, height: 80 },
  button: { backgroundColor: "#F97316", color: "#FFFFFF", paddingVertical: 10, paddingHorizontal: 20, borderRadius: 5, textAlign: "center", textDecoration: "none", fontFamily: "Oswald" },
  buttonSecondary: { backgroundColor: "#0EA5E9", color: "#FFFFFF", paddingVertical: 8, paddingHorizontal: 15, borderRadius: 5, textAlign: "center", textDecoration: "none", marginHorizontal: 5 },
});

export const PDFGenerator = ({ store }: PDFGeneratorProps) => {
  const { derived, ...userInput } = store;
  const fullBOM = [...derived.mainMaterials, derived.auxiliaryPackage].filter(Boolean) as BOMItem[];
  const auxDetails = [
    { name: "Mounting Rails", qty: (derived.auxiliaryPackage?.quantity || 0) * 4 },
    { name: "Mid Clamps", qty: (derived.auxiliaryPackage?.quantity || 0) * 8 },
    { name: "End Clamps", qty: 4 },
    { name: "L-Feet", qty: (derived.auxiliaryPackage?.quantity || 0) * 4 },
    { name: "Grounding Lugs & Wires", qty: 1 },
    { name: "Assorted Cables & Connectors", qty: 1 },
  ];

  const SummaryRow = ({ label, value }: { label: string; value: string }) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 5, paddingBottom: 5, borderBottom: "1pt solid #EEE" }}>
      <Text style={styles.textBold}>{label}:</Text>
      <Text>{value}</Text>
    </View>
  );

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>
          {store.locale === "en" ? "Your Custom Solar Power Proposal" : "Ang Iyong Pasadyang Solar Power Proposal"}
        </Text>
        <Text style={styles.text}>
          {store.locale === "en" 
            ? `Generated for: ${userInput.region} | Date: ${new Date().toLocaleDateString()}` 
            : `Ginawa para sa: ${userInput.region} | Petsa: ${new Date().toLocaleDateString()}`}
        </Text>

        <View style={styles.section}>
          <Text style={styles.h2}>{store.locale === "en" ? "Executive Summary" : "Buod ng Ehekutibo"}</Text>
          <SummaryRow label={store.locale === "en" ? "Recommended PV System Size" : "Inirerekomendang Laki ng PV"} value={`${derived.pvCapacityKWp.toFixed(2)} kWp`} />
          <SummaryRow label={store.locale === "en" ? "Recommended Battery Storage" : "Inirerekomendang Imbakan ng Baterya"} value={`${derived.batteryCapacityKWh.toFixed(1)} kWh`} />
          <SummaryRow label={store.locale === "en" ? "Estimated Total System Cost" : "Tinatayang Kabuuang Gastos ng Sistema"} value={`PHP ${derived.totalSystemCost.toLocaleString()}`} />
          <SummaryRow label={store.locale === "en" ? "Estimated Annual Savings" : "Tinatayang Taunang Matitipid"} value={`PHP ${derived.annualSavingsPHP.toLocaleString()}`} />
          <SummaryRow label={store.locale === "en" ? "Simple Payback Period" : "Simpleng Panahon ng Pagbawi ng Gastos"} value={`${derived.paybackYears?.toFixed(1) || "N/A"} ${store.locale === "en" ? "years" : "taon"}`} />
          <SummaryRow label={store.locale === "en" ? "Levelized Cost of Energy (LCOE)" : "Levelized na Gastos ng Enerhiya (LCOE)"} value={`PHP ${derived.lcoe?.toFixed(2) || "N/A"} / kWh`} />
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>{store.locale === "en" ? "Bill of Materials & Costing" : "Listahan ng Materyales at Gastos"}</Text>
          <View style={styles.table}>
            <View style={styles.tableRow}>
              <View style={{...styles.tableColHeader, width: "40%"}}><Text>Component</Text></View>
              <View style={{...styles.tableColHeader, width: "20%"}}><Text>Unit Price</Text></View>
              <View style={{...styles.tableColHeader, width: "15%"}}><Text>Qty</Text></View>
              <View style={{...styles.tableColHeader, width: "25%"}}><Text>Subtotal</Text></View>
            </View>
            {fullBOM.map(item => (
              <View style={styles.tableRow} key={item.product.sku}>
                <View style={{...styles.tableCol, width: "40%"}}><Text>{item.product.name}</Text></View>
                <View style={{...styles.tableCol, width: "20%"}}><Text>PHP {item.product.sourcingPrice.toLocaleString()}</Text></View>
                <View style={{...styles.tableCol, width: "15%"}}><Text>{item.quantity}</Text></View>
                <View style={{...styles.tableCol, width: "25%"}}><Text>PHP {item.subtotal.toLocaleString()}</Text></View>
              </View>
            ))}
            <View style={styles.tableRow}>
              <View style={{...styles.tableCol, width: "75%"}}><Text style={styles.textBold}>{store.locale === "en" ? "Installation Fee" : "Bayad sa Pag-install"}</Text></View>
              <View style={{...styles.tableCol, width: "25%"}}><Text style={styles.textBold}>PHP {derived.installationFee.amount.toLocaleString()}</Text></View>
            </View>
            <View style={styles.tableRow}>
              <View style={{...styles.tableCol, width: "75%", backgroundColor: "#E4E4E4"}}><Text style={styles.textBold}>{store.locale === "en" ? "TOTAL SYSTEM COST" : "KABUUANG GASTOS NG SISTEMA"}</Text></View>
              <View style={{...styles.tableCol, width: "25%", backgroundColor: "#E4E4E4"}}><Text style={styles.textBold}>PHP {derived.totalSystemCost.toLocaleString()}</Text></View>
            </View>
          </View>
        </View>
      </Page>

      {/* 其余两页保持不变 */}
      <Page size="A4" style={styles.page}>
        <Text style={{...styles.h2}}>{store.locale === "en" ? "Typhoon-Proof Installation Kit Details" : "Mga Detalye ng Kit sa Pag-install na Panlaban sa Bagyo"}</Text>
        <View style={styles.table}>
          <View style={styles.tableRow}>
            <View style={{...styles.tableColHeader, width: "80%"}}><Text>Component</Text></View>
            <View style={{...styles.tableColHeader, width: "20%"}}><Text>Est. Qty</Text></View>
          </View>
          {auxDetails.map(item => (
            <View style={styles.tableRow} key={item.name}>
              <View style={{...styles.tableCol, width: "80%"}}><Text>{item.name}</Text></View>
              <View style={{...styles.tableCol, width: "20%"}}><Text>{item.qty}</Text></View>
            </View>
          ))}
        </View>
        <Text style={{...styles.h2, marginTop: 20}}>{store.locale === "en" ? "Scan to View Products" : "I-scan para Tingnan ang mga Produkto"}</Text>
        <View style={styles.qrCodeSection}>
          {fullBOM.map(item => (
            <View key={item.product.id} style={styles.qrCodeItem}>
              <Image style={styles.qrCode} src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`/products/${item.product.sku}`)}`} />
              <Text style={{fontSize: 8, marginTop: 4, textAlign: "center"}}>{item.product.name}</Text>
            </View>
          ))}
        </View>
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>{store.locale === "en" ? "Ready to Go Solar?" : "Handa nang Mag-Solar?"}</Text>
        <Text style={{...styles.h2, fontSize: 16, marginBottom: 20}}>{store.locale === "en" ? "Let’s Make It Happen Today!" : "Gawin Natin Ito Ngayon!"}</Text>
        <View style={{...styles.section, alignItems: "center"}}>
          <Link src="/survey" style={styles.button}>
            <Text>{store.locale === "en" ? "Book a Free Expert Site Survey" : "Mag-book ng Libreng Expert Site Survey"}</Text>
          </Link>
          <Text style={{...styles.text, fontSize: 9, textAlign: "center", marginTop: 10, paddingHorizontal: 40}}>
            {store.locale === "en" 
              ? `"Our certified engineers will visit your site within 24-48 hours for a free, no-obligation assessment. We’ll check your roof, shading, and electrical setup, then provide a final optimized proposal tailored exactly to your needs."` 
              : `"Ang aming sertipikadong inhinyero ay bibisita sa inyong lugar sa loob ng 24-48 oras para sa libre at walang obligasyon na pag-aaral. Susuriin namin ang inyong bubong, lilim, at setup ng kuryente, pagkatapos ay bibigyan kayo ng pinakamahusay na plano na eksaktong angkop sa inyong pangangailangan."`}
          </Text>
        </View>
        <View style={{...styles.section, marginTop: 30, flexDirection: "row", justifyContent: "center"}}>
          <Link src="/login?action=save" style={styles.buttonSecondary}><Text>{store.locale === "en" ? "Save Scheme" : "I-save ang Eskema"}</Text></Link>
          <Link src="/login?action=download" style={styles.buttonSecondary}><Text>{store.locale === "en" ? "Download PDF" : "I-download ang PDF"}</Text></Link>
        </View>
        <View style={{...styles.section, marginTop: 10, flexDirection: "row", justifyContent: "center"}}>
          <Text style={{...styles.text, fontSize: 9, textAlign: "center"}}>{store.locale === "en" ? "Note: Saving and Downloading requires a free account." : "Tandaan: Ang pag-save at pag-download ay nangangailangan ng isang libreng account."}</Text>
        </View>
        <View style={{...styles.section, marginTop: 40, borderTopWidth: 1, borderTopColor: "#EEE", paddingTop: 20, alignItems: "center"}}>
          <Text style={{...styles.h2, fontSize: 14}}>{store.locale === "en" ? "Have Questions?" : "May mga Katanungan?"}</Text>
          <Link src="/contact?module=generator" style={{...styles.button, backgroundColor: "#4B5563"}}>
            <Text>{store.locale === "en" ? "Contact Our Solar Experts" : "Makipag-ugnayan sa Aming mga Eksperto sa Solar"}</Text>
          </Link>
        </View>
      </Page>
    </Document>
  );
};