import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { splitLyricsStanzas, type LyricStanza } from "../lib/exporters";
import type { SongData } from "../types/song";

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FCF8F0",
    paddingTop: 38,
    paddingBottom: 46,
    paddingHorizontal: 38,
    fontFamily: "Helvetica",
    color: "#3E2002",
  },
  headerBand: {
    backgroundColor: "#3E2002",
    borderRadius: 4,
    padding: 20,
    marginBottom: 18,
    color: "#FCF8F0",
  },
  accentBar: {
    width: 44,
    height: 4,
    backgroundColor: "#FF9D69",
    borderRadius: 2,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 14,
  },
  headerLeft: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: "Courier",
    fontSize: 8,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: "#FF9D69",
    marginBottom: 4,
  },
  title: {
    fontFamily: "Helvetica-Bold",
    fontSize: 20,
    color: "#FCF8F0",
    marginBottom: 4,
  },
  artist: {
    fontSize: 11,
    color: "#F3EAE0",
  },
  creditsBox: {
    borderWidth: 1,
    borderColor: "#6B4D30",
    backgroundColor: "#4D2B08",
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    minWidth: 160,
    maxWidth: 200,
  },
  creditText: {
    fontFamily: "Courier",
    fontSize: 7.5,
    color: "#F7EFE6",
    marginBottom: 2,
  },
  creditFeatured: {
    fontFamily: "Courier",
    fontSize: 7.5,
    color: "#C8FDAB",
    marginTop: 2,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 12,
  },
  col: {
    flex: 1,
  },
  sectionBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#F9D6BF",
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
    fontFamily: "Courier-Bold",
    fontSize: 7.5,
    textTransform: "uppercase",
    color: "#3E2002",
    marginBottom: 4,
  },
  line: {
    fontSize: 9.5,
    lineHeight: 1.48,
    color: "#3E2002",
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 38,
    right: 38,
    borderTopWidth: 0.75,
    borderTopColor: "#D7CBBF",
    paddingTop: 7,
    flexDirection: "row",
    justifyContent: "space-between",
    fontFamily: "Courier",
    fontSize: 7.5,
    color: "#7B6148",
  },
});

function chunkPairs(stanzas: LyricStanza[]): Array<[LyricStanza, LyricStanza | null]> {
  const pairs: Array<[LyricStanza, LyricStanza | null]> = [];
  for (let i = 0; i < stanzas.length; i += 2) {
    pairs.push([stanzas[i], stanzas[i + 1] ?? null]);
  }
  return pairs;
}

export function VinylLinerPdf({ song }: { song: SongData }) {
  const stanzas = splitLyricsStanzas(song.lyrics);
  const pairs = chunkPairs(stanzas);

  const renderStanza = (stanza: LyricStanza) => (
    <View>
      {stanza.section && (
        <Text style={styles.sectionBadge}>{stanza.section.replace(/^\[|\]$/g, "")}</Text>
      )}
      {stanza.lines.map((line, idx) => (
        <Text key={idx} style={styles.line}>
          {line || " "}
        </Text>
      ))}
    </View>
  );

  return (
    <Document title={`${song.artist} - ${song.title} (Vinyl Liner Notes)`} author={song.artist}>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerBand}>
          <View style={styles.accentBar} />
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Text style={styles.eyebrow}>Vinyl Liner Notes</Text>
              <Text style={styles.title}>{song.title}</Text>
              <Text style={styles.artist}>{song.artist}</Text>
            </View>

            <View style={styles.creditsBox}>
              <Text style={styles.creditText}>
                {`ALBUM: ${song.album || "Single / Unknown"}`}
              </Text>
              <Text style={styles.creditText}>
                {`DATE:  ${song.release_date || "N/A"}`}
              </Text>
              {song.featured_artists.length > 0 && (
                <Text style={styles.creditFeatured}>
                  {`FEAT:  ${song.featured_artists.join(", ")}`}
                </Text>
              )}
            </View>
          </View>
        </View>

        {pairs.map(([left, right], idx) => (
          <View
            key={idx}
            style={styles.twoColRow}
            wrap={left.lines.length > 14 || (right?.lines.length ?? 0) > 14}
          >
            <View style={styles.col}>{renderStanza(left)}</View>
            <View style={styles.col}>{right ? renderStanza(right) : null}</View>
          </View>
        ))}

        <View style={styles.footer} fixed>
          <Text>{`LINER EDITION · ${song.artist.toUpperCase()}`}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `${song.url ? "genius.com · " : ""}Page ${pageNumber}/${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
