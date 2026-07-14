import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export class PDFService {
  /**
   * Generates a complaint receipt PDF stream
   * @param {Object} complaint - Complete complaint record with ward and classification
   * @returns {Promise<Buffer>} - Resolves to the PDF buffer
   */
  static async generateReceipt(complaint) {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const chunks = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        // 1. Header banner
        doc
          .fillColor('#1e3a8a')
          .rect(0, 0, 595.28, 80) // A4 width is 595.28 pt
          .fill();

        doc
          .fillColor('#ffffff')
          .fontSize(20)
          .font('Helvetica-Bold')
          .text('MUNICIPAL CORPORATION - SMART CITY PORTAL', 50, 25, { align: 'center' });

        doc
          .fontSize(10)
          .font('Helvetica')
          .text('Official Complaint Submission Receipt', 50, 50, { align: 'center' });

        // Move cursor down
        doc.y = 100;

        // 2. Complaint Info Box (Left)
        doc.fillColor('#000000');
        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .text('Complaint Details', 50, doc.y);
        
        doc.moveTo(50, doc.y + 5).lineTo(380, doc.y + 5).stroke('#e5e7eb');
        doc.y += 15;

        const dateStr = new Date(complaint.createdAt).toLocaleString('en-US', {
          timeZone: 'Asia/Kolkata',
          hour12: true
        });

        doc
          .fontSize(10)
          .font('Helvetica-Bold').text('Complaint ID: ', 50, doc.y, { continued: true })
          .font('Helvetica').text(complaint.id)
          .font('Helvetica-Bold').text('Title: ', 50, doc.y + 15, { continued: true })
          .font('Helvetica').text(complaint.title)
          .font('Helvetica-Bold').text('Category: ', 50, doc.y + 30, { continued: true })
          .font('Helvetica').text(complaint.category)
          .font('Helvetica-Bold').text('Date Submitted: ', 50, doc.y + 45, { continued: true })
          .font('Helvetica').text(dateStr)
          .font('Helvetica-Bold').text('Status: ', 50, doc.y + 60, { continued: true })
          .font('Helvetica').text(complaint.status);

        // Emergency flag badge
        if (complaint.isEmergency) {
          doc
            .fillColor('#ef4444')
            .rect(50, doc.y + 78, 120, 18, { radius: 3 })
            .fill();
          doc
            .fillColor('#ffffff')
            .fontSize(8)
            .font('Helvetica-Bold')
            .text('EMERGENCY DISPATCH', 60, doc.y + 83);
        }

        // 3. QR Code Generation (Right Side)
        const trackUrl = `http://localhost:5173/citizen/track/${complaint.id}`;
        const qrDataUrl = await QRCode.toDataURL(trackUrl, { width: 120, margin: 1 });
        
        // Remove data URI prefix to get raw base64 string
        const qrBase64 = qrDataUrl.replace(/^data:image\/png;base64,/, '');
        const qrBuffer = Buffer.from(qrBase64, 'base64');

        doc.image(qrBuffer, 420, 100, { width: 120 });
        doc
          .fillColor('#6b7280')
          .fontSize(8)
          .font('Helvetica')
          .text('Scan to track live status', 420, 225, { width: 120, align: 'center' });

        // Reset text color
        doc.fillColor('#000000');
        
        // 4. Incident Location
        doc.y = 250;
        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .text('Location Information', 50, doc.y);
        doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).stroke('#e5e7eb');
        doc.y += 15;

        doc
          .fontSize(10)
          .font('Helvetica-Bold').text('Ward Name: ', 50, doc.y, { continued: true })
          .font('Helvetica').text(complaint.ward?.name || `Ward ID ${complaint.wardId}`)
          .font('Helvetica-Bold').text('Landmark: ', 50, doc.y + 15, { continued: true })
          .font('Helvetica').text(complaint.landmark || 'Not Provided')
          .font('Helvetica-Bold').text('GPS Coordinates: ', 50, doc.y + 30, { continued: true })
          .font('Helvetica').text(`${complaint.latitude.toFixed(6)}, ${complaint.longitude.toFixed(6)}`);

        // 5. Citizen Details (only if not anonymous)
        doc.y = doc.y + 55;
        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .text('Citizen & Contact Information', 50, doc.y);
        doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).stroke('#e5e7eb');
        doc.y += 15;

        if (complaint.isAnonymous) {
          doc
            .fontSize(10)
            .font('Helvetica-Oblique')
            .text('Submitted anonymously under Citizen Privacy Guidelines.', 50, doc.y);
        } else {
          doc
            .fontSize(10)
            .font('Helvetica-Bold').text('Submitter Name: ', 50, doc.y, { continued: true })
            .font('Helvetica').text(complaint.citizen?.name || 'Registered Citizen')
            .font('Helvetica-Bold').text('Preferred Contact: ', 50, doc.y + 15, { continued: true })
            .font('Helvetica').text(complaint.contactMethod);
        }

        // 6. Detailed Description
        doc.y = doc.y + 45;
        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .text('Incident Description', 50, doc.y);
        doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).stroke('#e5e7eb');
        doc.y += 15;

        doc
          .fontSize(10)
          .font('Helvetica')
          .text(complaint.description, 50, doc.y, { width: 495, align: 'justify', lineGap: 3 });

        // 7. Footer
        doc.y = 750;
        doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke('#e5e7eb');
        doc
          .fillColor('#9ca3af')
          .fontSize(8)
          .text('Smart City Grievance Redressal and Support Services.', 50, doc.y + 10, { align: 'left' })
          .text(`Generated on ${new Date().toLocaleDateString()}`, 400, doc.y + 10, { align: 'right' });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}
