import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { splitLyricsStanzas } from "../lib/exporters";
import type { SongData } from "../types/song";

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    paddingTop: 40,
    paddingBottom: 46,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    color: "#3E2002",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 2,
    borderBottomColor: "#3E2002",
    paddingBottom: 12,
    marginBottom: 12,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#C8FDAB",
    borderWidth: 0.75,
    borderColor: "#A0D882",
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    fontFamily: "Courier-Bold",
    fontSize: 7.5,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  title: {
    fontFamily: "Helvetica-Bold",
    fontSize: 20,
    color: "#3E2002",
    marginBottom: 3,
  },
  subtitle: {
    fontSize: 10,
    color: "#5C4228",
  },
  keyBox: {
    backgroundColor: "#FCF8F0",
    borderWidth: 0.75,
    borderColor: "#D8CFC4",
    borderRadius: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    fontFamily: "Courier",
    fontSize: 8,
    color: "#5C4228",
  },
  colHeaders: {
    flexDirection: "row",
    borderBottomWidth: 0.75,
    borderBottomColor: "#E0D7CD",
    paddingBottom: 5,
    marginBottom: 6,
    fontFamily: "Courier",
    fontSize: 7.5,
    textTransform: "uppercase",
    color: "#7B6148",
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#ECE5DC",
    paddingVertical: 9,
    gap: 16,
  },
  lyricCol: {
    flex: 2.1,
  },
  notesCol: {
    flex: 1,
    backgroundColor: "#FCF8F0",
    borderWidth: 0.75,
    borderStyle: "dashed",
    borderColor: "#D5C8BA",
    borderRadius: 4,
    padding: 8,
    justifyContent: "space-between",
  },
  notesTitle: {
    fontFamily: "Courier",
    fontSize: 7,
    color: "#9A846D",
    marginBottom: 6,
  },
  ruleLine: {
    borderBottomWidth: 0.5,
    borderBottomColor: "#DFD5CA",
    height: 14,
  },
  sectionPill: {
    alignSelf: "flex-start",
    backgroundColor: "#C8FDAB",
    borderRadius: 99,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontFamily: "Courier",
    fontSize: 8,
    color: "#3E2002",
    marginBottom: 5,
  },
  line: {
    fontSize: 10,
    lineHeight: 1.65,
    color: "#3E2002",
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontFamily: "Courier",
    fontSize: 7.5,
    color: "#8A7158",
  },
});

export function StudioSongbookPdf({ song }: { song: SongData }) {
  const stanzas = splitLyricsStanzas(song.lyrics);

  return (
    <Document title={`${song.artist} - ${song.title} (Studio Songbook)`} author={song.artist}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.badge}>Studio Songbook · Performance Sheet</Text>
            <Text style={styles.title}>{song.title}</Text>
            <Text style={styles.subtitle}>
              {song.artist}
              {song.album ? ` · ${song.album}` : ""}
            </Text>
          </View>

          <View style={styles.keyBox}>
            <Text>KEY / BPM: ______</Text>
            <Text style={{ marginTop: 4 }}>CAPO / TUNING: ______</Text>
          </View>
        </View>

        <View style={styles.colHeaders}>
          <Text style={{ flex: 2.1 }}>Vocals & Lyrics</Text>
          <Text style={{ flex: 1, paddingLeft: 16 }}>Chords / Cues</Text>
        </View>

        {stanzas.map((stanza, idx) => (
          <View key={idx} style={styles.row} wrap={stanza.lines.length > 14}>
            <View style={styles.lyricCol}>
              {stanza.section && <Text style={styles.sectionPill}>{stanza.section}</Text>}
              {stanza.lines.map((line, lineIdx) => (
                <Text key={lineIdx} style={styles.line}>
                  {line || " "}
                </Text>
              ))}
            </View>

            <View style={styles.notesCol}>
              <Text style={styles.notesTitle}>NOTES</Text>
              <View>
                <View style={styles.ruleLine} />
                <View style={styles.ruleLine} />
                <View style={styles.ruleLine} />
              </View>
            </View>
          </View>
        ))}

        <View style={styles.footer} fixed>
          <Text>{`${song.title} — Studio Songbook`}</Text>
          <Text
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}
