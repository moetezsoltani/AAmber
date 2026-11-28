const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { marked } = require('marked');

function stripHtml(html) {
  return html.replace(/<[^>]*>/g, '');
}

function cleanText(text) {
  // Simple markdown inline syntax stripping for pdfkit text
  let cleaned = text
    .replace(/\*\*([^*]+)\*\*/g, '$1') // Bold
    .replace(/\*([^*]+)\*/g, '$1')     // Italic
    .replace(/__([^_]+)__/g, '$1')     // Bold
    .replace(/_([^_]+)_/g, '$1')       // Italic
    .replace(/`([^`]+)`/g, '$1')       // Inline code
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)'); // Links
  return stripHtml(cleaned);
}

function renderMarkdownToPdf(mdPath, pdfPath, title) {
  return new Promise((resolve, reject) => {
    try {
      const markdown = fs.readFileSync(mdPath, 'utf8');
      const tokens = marked.lexer(markdown);
      
      const doc = new PDFDocument({
        margin: 50,
        info: {
          Title: title,
          Author: 'Antigravity AI',
        }
      });

      const writeStream = fs.createWriteStream(pdfPath);
      doc.pipe(writeStream);

      // Document Title
      doc.font('Helvetica-Bold').fontSize(26).text(title, { align: 'center' });
      doc.moveDown(2);

      tokens.forEach(token => {
        // Prevent page overflow issues by checking Y position if needed
        if (doc.y > 700) {
          doc.addPage();
        }

        switch (token.type) {
          case 'heading': {
            const size = token.depth === 1 ? 20 : token.depth === 2 ? 16 : 12;
            doc.moveDown(1);
            doc.font('Helvetica-Bold')
               .fontSize(size)
               .fillColor('#1E293B') // Slate 800
               .text(cleanText(token.text));
            doc.moveDown(0.5);
            break;
          }
          case 'paragraph': {
            doc.font('Helvetica')
               .fontSize(10)
               .fillColor('#334155') // Slate 700
               .text(cleanText(token.text), { align: 'justify', lineGap: 3 });
            doc.moveDown(1);
            break;
          }
          case 'list': {
            token.items.forEach(item => {
              doc.font('Helvetica')
                 .fontSize(10)
                 .fillColor('#334155')
                 .text('  • ' + cleanText(item.text), { lineGap: 2 });
            });
            doc.moveDown(1);
            break;
          }
          case 'code': {
            doc.font('Courier')
               .fontSize(8.5)
               .fillColor('#0F172A') // Darker slate
               .text(token.text, {
                 indent: 15,
                 lineGap: 2
               });
            doc.moveDown(1);
            break;
          }
          case 'hr': {
            doc.moveDown(0.5);
            doc.strokeColor('#E2E8F0')
               .moveTo(50, doc.y)
               .lineTo(550, doc.y)
               .stroke();
            doc.moveDown(1);
            break;
          }
          case 'space': {
            doc.moveDown(0.5);
            break;
          }
          default:
            // For other token types, just print cleaned text if text is present
            if (token.text) {
              doc.font('Helvetica')
                 .fontSize(10)
                 .fillColor('#334155')
                 .text(cleanText(token.text));
              doc.moveDown(1);
            }
            break;
        }
      });

      doc.end();
      writeStream.on('finish', () => resolve(pdfPath));
      writeStream.on('error', (err) => reject(err));
    } catch (err) {
      reject(err);
    }
  });
}

async function run() {
  try {
    console.log("Generating rapport.pdf...");
    await renderMarkdownToPdf('rapport.md', 'rapport.pdf', 'Rapport Technique - Benchmark-T');
    console.log("rapport.pdf generated successfully!");

    console.log("Generating README.pdf...");
    await renderMarkdownToPdf('README.md', 'README.pdf', 'README - Benchmark-T');
    console.log("README.pdf generated successfully!");
  } catch (err) {
    console.error("Error generating PDFs:", err);
    process.exit(1);
  }
}

run();
