import express from 'express';
import prisma from '../utils/db.js';
import {
  saveLead,
  fetchVariables,
  bulkStatusChange,
  bulkReassign,
  markReplied,
} from '../controllers/leadController.js';
import {
  requireAuth,
  isAdminUser,
} from '../middleware/auth.js';

const router = express.Router();

// 1. Manual Lead Registration (POST /api/leads)
router.post('/', requireAuth, triggerN8nOnLeadCreate, saveLead);

// 2. Load Configuration Dropdowns (GET /api/leads/variables)
router.get('/variables', requireAuth, fetchVariables);

// Bulk Actions
router.post('/bulk-status', requireAuth, bulkStatusChange);
router.post('/bulk-assign', requireAuth, bulkReassign);

// Manual Reply Logging
router.post('/:id/reply', requireAuth, markReplied);

// 3. Dynamic Lead Retrieval with Source & Status Filtering
// GET /api/leads
router.get('/', requireAuth, async (req, res) => {
  try {
    const { search, status_id, source_id } = req.query;
    const isAdmin = isAdminUser(req.user);

    const where = {
      deleted_at: null,
    };

    if (!isAdmin) {
      where.assigned_user_id = req.user.id;
    }

    if (status_id) {
      const parsedStatusId = Number.parseInt(status_id, 10);
      if (!Number.isNaN(parsedStatusId)) {
        where.status_id = parsedStatusId;
      }
    }

    if (source_id) {
      const parsedSourceId = Number.parseInt(source_id, 10);
      if (!Number.isNaN(parsedSourceId)) {
        where.source_id = parsedSourceId;
      }
    }

    const searchValue = String(search || '').trim();

    if (searchValue) {
      where.OR = [
        { first_name: { contains: searchValue } },
        { last_name: { contains: searchValue } },
        { email: { contains: searchValue } },
        { company_name: { contains: searchValue } },
      ];
    }

    const leads = await prisma.lead.findMany({
      where,
      include: {
        status: true,
        source: true,
        assigned_to: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    return res.json(leads);
  } catch (err) {
    console.error('Error fetching leads:', err);
    return res.status(500).json({
      error: 'Failed to retrieve pipeline leads.',
    });
  }
});

// 4. Soft-Delete Lead (DELETE /api/leads/:id)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const leadId = Number.parseInt(req.params.id, 10);

    if (Number.isNaN(leadId)) {
      return res.status(400).json({
        error: 'Invalid lead ID.',
      });
    }

    const isAdmin = isAdminUser(req.user);

    const existingLead = await prisma.lead.findFirst({
      where: {
        id: leadId,
        deleted_at: null,
        ...(isAdmin
          ? {}
          : {
              assigned_user_id: req.user.id,
            }),
      },
    });

    if (!existingLead) {
      return res.status(404).json({
        error: 'Lead not found or access is restricted.',
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.lead.update({
        where: {
          id: leadId,
        },
        data: {
          deleted_at: new Date(),
        },
      });

      await tx.leadActivity.create({
        data: {
          lead_id: leadId,
          user_id: req.user.id,
          activity_type: 'updated',
          description: 'Lead profile deleted from directory.',
        },
      });
    });

    return res.json({
      success: true,
    });
  } catch (err) {
    console.error('Error deleting lead:', err);

    return res.status(500).json({
      error: 'Failed to delete lead from database.',
    });
  }
});


const triggerN8nOnLeadCreate = (req, res, next) => {
  const origJson = res.json.bind(res);
  res.json = async (body) => {
    try {
      if (res.statusCode >= 200 && res.statusCode < 300 && process.env.N8N_WEBHOOK_URL) {
        const lead = body?.lead || body?.data || body;
        if (lead && lead.id) {
          await fetch(process.env.N8N_WEBHOOK_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET || '',
            },
            body: JSON.stringify({
              ...lead,
              initial_note: req.body?.notes || req.body?.note || req.body?.message || '',
            }),
            signal: AbortSignal.timeout(4000),
          });
        }
      }
    } catch (err) {
      console.error('n8n trigger failed:', err.message);
    }
    return origJson(body);
  };
  next();
};

// n8n AI Enrichment Callback (PATCH /api/leads/:id/ai-enrich)
router.patch('/:id/ai-enrich', async (req, res) => {
  try {
    const expectedSecret = process.env.N8N_WEBHOOK_SECRET;
    if (expectedSecret && req.headers['x-webhook-secret'] !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized webhook callback.' });
    }

    const leadId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(leadId)) {
      return res.status(400).json({ error: 'Invalid lead ID.' });
    }

    const existingLead = await prisma.lead.findFirst({
      where: { id: leadId, deleted_at: null },
    });

    if (!existingLead) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const { score, tier, reasoning, subject, followUpEmail, ghlContactId } = req.body || {};
    const validTiers = ['cold', 'warm', 'hot'];
    const normalizedTier = validTiers.includes(String(tier || '').toLowerCase())
      ? String(tier).toLowerCase()
      : existingLead.interest_level;

    const noteLines = [
      `AI Lead Score: ${score ?? 'N/A'}/10 (${normalizedTier.toUpperCase()})`,
      reasoning ? `Reasoning: ${reasoning}` : '',
      subject ? `Suggested Subject: ${subject}` : '',
      followUpEmail ? `Draft Follow-Up:\n${followUpEmail}` : '',
      ghlContactId ? `GoHighLevel Contact ID: ${ghlContactId}` : '',
    ].filter(Boolean).join('\n\n');

    const updatedLead = await prisma.$transaction(async (tx) => {
      const updated = await tx.lead.update({
        where: { id: leadId },
        data: { interest_level: normalizedTier },
      });

      await tx.leadNote.create({
        data: {
          lead_id: leadId,
          user_id: existingLead.assigned_user_id,
          note: noteLines,
        },
      });

      await tx.leadActivity.create({
        data: {
          lead_id: leadId,
          user_id: existingLead.assigned_user_id,
          activity_type: 'note',
          description: `AI Agent scored lead ${score ?? '-'}/10 (${normalizedTier.toUpperCase()})${ghlContactId ? ' & synced to GoHighLevel' : ''}.`,
        },
      });

      return updated;
    });

    return res.json({ success: true, lead: updatedLead });
  } catch (err) {
    console.error('AI enrich callback error:', err);
    return res.status(500).json({ error: 'Failed to save AI enrichment.' });
  }
});

export default router;
