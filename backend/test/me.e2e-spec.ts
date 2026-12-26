import { createTestApp, TestApp } from './support/test-app';
import { DANA, NOAH } from './support/sign-in';
import { api } from './support/api';

describe('names (U6)', () => {
  let t: TestApp;
  let noah: ReturnType<typeof api>;
  beforeEach(async () => {
    t = await createTestApp();
    noah = api(t, await t.signIn.token(NOAH));
  });
  afterEach(() => t.close());

  it('has no name until the person gives one, and then lets them in', async () => {
    const before = await noah.http().get('/api/me').expect(200);
    expect(before.body).toEqual({ id: NOAH.id, name: null, email: NOAH.email });

    const saved = await noah.http().put('/api/me').send({ name: '  Noah Kim ' }).expect(200);
    expect(saved.body).toEqual({ id: NOAH.id, name: 'Noah Kim', email: NOAH.email });
    expect((await noah.http().get('/api/me')).body.name).toBe('Noah Kim');
    await noah.http().get('/api/contacts').expect(200);
  });

  it.each([
    ['missing', {}, 'Enter your name'],
    ['empty', { name: '   ' }, 'Enter your name'],
    ['not text', { name: 5 }, 'Enter your name'],
    ['over 80 characters', { name: 'x'.repeat(81) }, 'Use 80 characters or fewer'],
  ])('refuses a name that is %s', async (_, body, message) => {
    const res = await noah.http().put('/api/me').send(body).expect(422);
    expect(res.body.fields.name).toBe(message);
  });

  it('accepts 80 characters, not counting the spaces at either end', async () => {
    await noah
      .http()
      .put('/api/me')
      .send({ name: ` ${'x'.repeat(80)} ` })
      .expect(200);
  });

  it("changes only the person's own name, whatever the request says", async () => {
    await noah.http().put('/api/me').send({ name: 'Noah Kim', id: DANA.id, email: DANA.email }).expect(200);
    expect((await api(t).http().get('/api/me')).body.name).toBe('Dana Reyes');
  });

  it('shows a changed name on records already added (U10)', async () => {
    const org = await api(t).org();
    await api(t).http().put('/api/me').send({ name: 'Dana Cruz' }).expect(200);
    const res = await api(t).http().get(`/api/organizations/${org.id}`).expect(200);
    expect(res.body.addedBy).toEqual({ id: DANA.id, name: 'Dana Cruz' });
  });
});
