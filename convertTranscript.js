  //const inputFile = "./transcripts/vid1.txt";
  // //const outputFile = "./public/transcripts/vid1.json";
import fs from "fs";
import path from "path";

function timeToSeconds(timeStr) {
  const parts = timeStr.split(":").map(Number);
  if (parts.length === 2) {
    const [m, s] = parts;
    return m * 60 + s;
  } else if (parts.length === 3) {
    const [h, m, s] = parts;
    return h * 3600 + m * 60 + s;
  }
  return 0;
}

function convertTranscript() {
  const inputPath = path.resolve("./transcripts/vid1.txt");
  const outputPath = path.resolve("./public/transcripts/vid1.json");

  const rawText = fs.readFileSync(inputPath, "utf8");

  // Split by line and remove empty lines
  const lines = rawText.split(/\r?\n/).filter(Boolean);

  const result = [];

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^(\d{2}:\d{2}(?::\d{2})?):\s*(.*)$/);
    if (match) {
      const start = timeToSeconds(match[1]);
      const text = match[2].trim();

      // Estimate end time as start of next line or +3 seconds for last line
      let end = (i + 1 < lines.length)
        ? timeToSeconds(lines[i + 1].match(/^(\d{2}:\d{2}(?::\d{2})?):/)[1])
        : start + 3;

      if (end <= start) end = start + 2;

      result.push({ start, end, text });
    }
  }

  // Ensure output directory exists
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), "utf8");

  console.log(`Transcript converted successfully to ${outputPath}`);
  console.log(`Entries created: ${result.length}`);
}

convertTranscript();