import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { seedDatabase } from '../src/seed.js';
import { createApp } from '../src/app.js';

let app;
let organizerToken = '';
let partnerToken = '';
let donorToken = '';
let adminToken = '';
let createdCampaignId = '';
let createdRegistrationId = '';

before(async () => {
  process.env.NODE_ENV = 'test';
  await connectDb();
  await seedDatabase({ reset: true });
  app = createApp();

  // Sign in all 4 seeded roles
  const [orgRes, partnerRes, donorRes, adminRes] = await Promise.all([
    request(app)
      .post('/api/auth/login')
      .send({ email: 'organizer@bloodlink.pk', password: 'Organizer123!' }),
    request(app)
      .post('/api/auth/login')
      .send({ email: 'partner@bloodlink.pk', password: 'Partner123!' }),
    request(app)
      .post('/api/auth/login')
      .send({ email: 'donor@bloodlink.pk', password: 'Donor123!' }),
    request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@bloodlink.pk', password: 'Admin123!' }),
  ]);

  organizerToken = orgRes.body.token;
  partnerToken = partnerRes.body.token;
  donorToken = donorRes.body.token;
  adminToken = adminRes.body.token;
});

after(async () => {
  await disconnectDb();
});

describe('BloodLink MERN API — Health, CRUD, Analytics & Role/Ownership Authorization', () => {
  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('GET /api/campaigns returns seeded campaigns and supports search/filter', async () => {
    const res = await request(app).get('/api/campaigns?search=NUST');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.campaigns.length >= 1);
    assert.ok(res.body.campaigns.some((c) => c.title.includes('NUST')));
  });

  it('GET /api/campaigns/analytics/summary returns blood-group demand metrics', async () => {
    const res = await request(app).get('/api/campaigns/analytics/summary');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.summary.totalCampaigns, 8);
    assert.equal(res.body.summary.bloodGroupDemand.length, 8);
  });

  it('POST /api/campaigns rejects unauthenticated requests with 401', async () => {
    const res = await request(app).post('/api/campaigns').send({
      title: 'Unauthorized Drive',
      organizer: 'Test',
      location: 'Test Venue',
      date: '2027-02-01',
      startTime: '09:00',
      endTime: '12:00',
      requiredBloodGroups: ['O+'],
      capacity: 20,
      description: 'Should fail without JWT token.',
      contact: '0300-0000000',
    });
    assert.equal(res.status, 401);
  });

  it('POST /api/campaigns rejects donor role with 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Donor Attempt Drive',
        organizer: 'Donor',
        location: 'Some Hall',
        date: '2027-02-01',
        startTime: '09:00',
        endTime: '12:00',
        requiredBloodGroups: ['O+'],
        capacity: 20,
        description: 'Donors cannot create campaigns.',
        contact: '0300-0000000',
      });
    assert.equal(res.status, 403);
  });

  it('POST /api/campaigns rejects invalid payload (endTime <= startTime) with 422', async () => {
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Invalid Time Drive',
        organizer: 'Red Crescent',
        location: 'Central Hall',
        date: '2027-02-01',
        startTime: '14:00',
        endTime: '10:00',
        requiredBloodGroups: ['O+'],
        capacity: 20,
        description: 'End time is before start time.',
        contact: '0300-0000000',
      });
    assert.equal(res.status, 422);
  });

  it('POST /api/campaigns creates a campaign for organizer (201) and blocks overlapping conflict (409)', async () => {
    const payload = {
      title: 'G-11 Community Blood Drive',
      organizer: 'Islamabad Welfare',
      location: 'G-11 Markaz Community Hall',
      date: '2027-02-10',
      startTime: '10:00',
      endTime: '14:00',
      requiredBloodGroups: ['O+', 'A+'],
      capacity: 30,
      description: 'Community drive in G-11 Islamabad for emergency blood reserves.',
      contact: '051-5551122',
    };

    const createRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send(payload);

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.campaign.code, 'CAM-009');
    createdCampaignId = createRes.body.campaign.id;

    // Overlapping venue + time should return 409 Conflict
    const conflictRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        ...payload,
        title: 'Conflicting Drive',
        startTime: '12:00',
        endTime: '16:00',
      });
    assert.equal(conflictRes.status, 409);
  });

  it('PUT /api/campaigns/:id enforces ownership (403 for another organizer, 200 for owner & admin)', async () => {
    // Partner organizer tries to edit primary organizer's campaign -> 403
    const forbiddenRes = await request(app)
      .put(`/api/campaigns/${createdCampaignId}`)
      .set('Authorization', `Bearer ${partnerToken}`)
      .send({
        title: 'Hijacked Title',
        organizer: 'Partner',
        location: 'G-11 Markaz Community Hall',
        date: '2027-02-10',
        startTime: '10:00',
        endTime: '14:00',
        requiredBloodGroups: ['O+'],
        capacity: 30,
        description: 'Should be rejected due to ownership check.',
        contact: '051-5551122',
      });
    assert.equal(forbiddenRes.status, 403);

    // Owner updates successfully -> 200
    const ownerRes = await request(app)
      .put(`/api/campaigns/${createdCampaignId}`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'G-11 Community Blood Drive (Updated)',
        organizer: 'Islamabad Welfare',
        location: 'G-11 Markaz Community Hall',
        date: '2027-02-10',
        startTime: '10:00',
        endTime: '14:00',
        requiredBloodGroups: ['O+', 'A+'],
        capacity: 35,
        description: 'Updated capacity and title for G-11 Islamabad drive.',
        contact: '051-5551122',
      });
    assert.equal(ownerRes.status, 200);
    assert.equal(ownerRes.body.campaign.capacity, 35);

    // Admin can also update any campaign -> 200
    const adminRes = await request(app)
      .put(`/api/campaigns/${createdCampaignId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'G-11 Community Blood Drive (Admin Verified)',
        organizer: 'Islamabad Welfare',
        location: 'G-11 Markaz Community Hall',
        date: '2027-02-10',
        startTime: '10:00',
        endTime: '14:00',
        requiredBloodGroups: ['O+', 'A+'],
        capacity: 40,
        description: 'Admin verified campaign details.',
        contact: '051-5551122',
      });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.campaign.capacity, 40);
  });

  it('POST /api/registrations & DELETE /api/registrations/:id validate eligibility, duplicates, and ownership', async () => {
    // Incompatible blood group (AB- not in ['O+', 'A+']) -> 422
    const badBgRes = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        campaignId: createdCampaignId,
        name: 'Ayesha Khan',
        email: 'donor@bloodlink.pk',
        phone: '0300-5551234',
        bloodGroup: 'AB-',
      });
    assert.equal(badBgRes.status, 422);

    // Valid registration -> 201
    const okRes = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        campaignId: createdCampaignId,
        name: 'Ayesha Khan',
        email: 'donor@bloodlink.pk',
        phone: '0300-5551234',
        bloodGroup: 'O+',
      });
    assert.equal(okRes.status, 201);
    createdRegistrationId = okRes.body.registration.id;

    // Duplicate registration -> 409
    const dupRes = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        campaignId: createdCampaignId,
        name: 'Ayesha Khan',
        email: 'donor@bloodlink.pk',
        phone: '0300-5551234',
        bloodGroup: 'O+',
      });
    assert.equal(dupRes.status, 409);

    // Another organizer (partnerToken) who doesn't own the campaign or registration -> 403
    const forbiddenCancel = await request(app)
      .delete(`/api/registrations/${createdRegistrationId}`)
      .set('Authorization', `Bearer ${partnerToken}`);
    assert.equal(forbiddenCancel.status, 403);

    // Donor cancels their own registration -> 200
    const cancelRes = await request(app)
      .delete(`/api/registrations/${createdRegistrationId}`)
      .set('Authorization', `Bearer ${donorToken}`);
    assert.equal(cancelRes.status, 200);
  });

  it('DELETE /api/campaigns/:id enforces ownership (403 for non-owner, 200 for owner)', async () => {
    const forbiddenDel = await request(app)
      .delete(`/api/campaigns/${createdCampaignId}`)
      .set('Authorization', `Bearer ${partnerToken}`);
    assert.equal(forbiddenDel.status, 403);

    const ownerDel = await request(app)
      .delete(`/api/campaigns/${createdCampaignId}`)
      .set('Authorization', `Bearer ${organizerToken}`);
    assert.equal(ownerDel.status, 200);
  });
});
