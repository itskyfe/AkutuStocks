const aiClientService = require('../services/ai-client.service');
const aiDataService = require('../services/ai-data.service');
const pool = require('../config/db');

const saveInferenceLog = async ({
  userId,
  question,
  intent,
  confidence,
  answer,
}) => {
  await pool.query(
    `INSERT INTO ai_inference_logs
     (user_id, question, intent, score, answer)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, question, intent, confidence, answer]
  );
};

const askAI = async (req, res, next) => {
  const userId = req.user.id;
  const userRole = req.user.role;
  const question = req.body.question.trim();

  let intent = null;
  let confidence = null;

  try {
    // Tahap 1: Mengenali maksud pertanyaan.
    const prediction = await aiClientService.predictIntent(question);

    intent = prediction.intent;
    confidence = Number(prediction.confidence);

    if (!intent || !Number.isFinite(confidence)) {
      const error = new Error('Format respons prediksi AI tidak valid');
      error.statusCode = 502;
      throw error;
    }

    // Mencegah produk terhapus muncul kembali dalam jawaban chatbot.
    const deletedProductMentioned =
      await aiDataService.isDeletedProductMentioned(question);

    if (deletedProductMentioned) {
      const answer =
        'Produk yang dimaksud sudah tidak tersedia dalam data inventaris aktif. Silakan periksa kembali daftar barang yang tersedia.';

      await saveInferenceLog({
        userId,
        question,
        intent,
        confidence,
        answer,
      });

      return res.status(200).json({
        success: true,
        message: 'Pertanyaan AI berhasil diproses',
        data: {
          question,
          intent,
          confidence,
          answer,
          source: 'system',
          references: [],
          notice: null,
          notice_code: null,
        },
      });
    }

    // Tahap 2: Mengambil data sesuai intent dan hak akses pengguna.
    const data = await aiDataService.getAIData(
      intent,
      question,
      { id: userId, role: userRole }
    );

    // Tahap 3: Semua intent dikirim ke layanan AI.
    const aiResponse = await aiClientService.askAI({
      question,
      intent,
      data,
    });

    if (!aiResponse.answer) {
      const error = new Error('Layanan AI tidak memberikan jawaban');
      error.statusCode = 502;
      throw error;
    }

    // Tahap 4: Menyimpan riwayat penggunaan AI.
    await saveInferenceLog({
      userId,
      question,
      intent,
      confidence,
      answer: aiResponse.answer,
    });

    // Tahap 5: Mengirim jawaban ke frontend.
    return res.status(200).json({
      success: true,
      message: 'Pertanyaan AI berhasil diproses',
      data: {
        question,
        intent,
        confidence,
        answer: aiResponse.answer,
        source: aiResponse.source || 'fallback',
        references: aiResponse.references || [],
        notice: aiResponse.notice || null,
        notice_code: aiResponse.notice_code || null,
      },
    });
  } catch (error) {
    // Mencoba mencatat pertanyaan yang gagal diproses.
    try {
      await saveInferenceLog({
        userId,
        question,
        intent,
        confidence,
        answer: null,
      });
    } catch (logError) {
      console.error('Gagal menyimpan log kegagalan AI:', logError.message);
    }

    // Menerjemahkan error layanan AI menjadi Service Unavailable.
    if (
      !error.statusCode &&
      (
        error.status ||
        error.name === 'AbortError' ||
        error.name === 'TypeError'
      )
    ) {
      error.statusCode = 503;
      error.message = 'Layanan AI sedang tidak tersedia. Silakan coba lagi.';
    }

    next(error);
  }
};

module.exports = {
  askAI,
};
