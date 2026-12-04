import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { splitLyricsStanzas } from "../lib/exporters";
import type { SongData } from "../types/song";

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    paddingTop: 48,
    paddingBottom: 52,
    paddingHorizontal: 50,
    fontFamily: "Helvetica",
    color: "#3E2002",
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: "#D8CFC4",
    paddingBottom: 14,
    marginBottom: 18,
  },
  eyebrow: {
    fontFamily: "Courier",
    fontSize: 8.5,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: "#7B6148",
    marginBottom: 6,
  },
  title: {
    fontFamily: "Times-Bold",
    fontSize: 24,
    color: "#3E2002",
    marginBottom: 6,
  },
  metaRow: {
    fontSize: 10,
    color: "#5C4228",
  },
  featured: {
    fontSize: 9,
    color: "#7B6148",
    marginTop: 4,
  },
  stanza: {
    marginBottom: 14,
  },
  section: {
    fontFamily: "Courier",
    fontSize: 8.5,
    color: "#7B6148",
    marginBottom: 4,
  },
  line: {
    fontSize: 10.5,
    lineHeight: 1.55,
    color: "#3E2002",
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 50,
    right: 50,
    borderTopWidth: 0.75,
    borderTopColor: "#E5DDD3",
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    fontFamily: "Courier",
    fontSize: 8,
    color: "#8A7158",
  },
});

export function MinimalistPdf({ song }: { song: SongData }) {
  const stanzas = splitLyricsStanzas(song.lyrics);
  const metaParts = [
    song.artist,
    song.album || "Single / Unknown",
    song.release_date || "N/A",
  ];

  return (
    <Document title={`${song.artist} - ${song.title}`} author={song.artist}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Minimalist Editorial · Lyric Sheet</Text>
          <Text style={styles.title}>{song.title}</Text>
          <Text style={styles.metaRow}>{metaParts.join(" · ")}</Text>
          {song.featured_artists.length > 0 && (
            <Text style={styles.featured}>
              Featuring {song.featured_artists.join(", ")}
            </Text>
          )}
        </View>

        {stanzas.map((stanza, idx) => (
          <View key={idx} style={styles.stanza} wrap={stanza.lines.length > 14}>
            {stanza.section && <Text style={styles.section}>{stanza.section}</Text>}
            {stanza.lines.map((line, lineIdx) => (
              <Text key={lineIdx} style={styles.line}>
                {line || " "}
              </Text>
            ))}
          </View>
        ))}

        <View style={styles.footer} fixed>
          <Text>{`${song.artist} — ${song.title}`}</Text>
          <Text
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}
