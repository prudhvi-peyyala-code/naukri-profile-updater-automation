const fs = require('fs');
const { PDFDocument, rgb } = require('pdf-lib');

/**
 * Add hidden text to a PDF for updating.
 * Returns the path of the modified PDF.
 */
async function addHiddenTextToPDF(originalPath, modifiedPath) {
  if (!fs.existsSync(originalPath)) {
    throw new Error('Original resume PDF does not exist');
  }

  const existingPdfBytes = fs.readFileSync(originalPath);
  const pdfDoc = await PDFDocument.load(existingPdfBytes);
  const pages = pdfDoc.getPages();
  const firstPage = pages[0];

  // Add hidden text off the visible area
  firstPage.drawText('A', {
    x: 700,
    y: 10,
    size: 5,
    color: rgb(0.5, 0.5, 0.5),
  });

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(modifiedPath, pdfBytes);
  return modifiedPath;
}

module.exports = { addHiddenTextToPDF };
