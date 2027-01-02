import { createTestApp, TestApp } from './support/test-app';
import { DANA, NOAH } from './support/sign-in';
import { api, TODAY } from './support/api';

const dana = { id: DANA.id, name: DANA.name };
const noah = { id: NOAH.id, name: NOAH.name };

/** Dana adds the records and Noah changes them, so the two can be told apart. */
describe('who added what (U8)', () => {
  let t: TestApp;
  let asDana: ReturnType<typeof api>;
  let asNoah: ReturnType<typeof api>;
  let orgId: number;
  let contactId: number;
  beforeEach(async () => {
    t = await createTestApp({ people: [DANA, NOAH] });
    asDana = api(t);
    asNoah = api(t, await t.signIn.token(NOAH));
    orgId = (await asDana.org()).id;
    contactId = (await asDana.contact({ organizationId: orgId })).id;
  });
  afterEach(() => t.close());

  const read = async (path: string) => (await asDana.http().get(`/api${path}`).expect(200)).body;
  const patch = (path: string, body: object) => asNoah.http().patch(`/api${path}`).send(body).expect(200);

  it('credits both to the person who adds a record, everywhere it is returned', async () => {
    const deal = await asDana.deal(orgId, { contactId });
    await asDana.activity({ dealId: deal.id });
    const credited = { addedBy: dana, updatedBy: dana };

    expect(deal).toMatchObject(credited);
    const [org, contact] = [await read(`/organizations/${orgId}`), await read(`/contacts/${contactId}`)];
    for (const record of [
      org,
      org.contacts[0],
      org.deals[0],
      contact,
      contact.deals[0],
      (await read('/organizations'))[0],
      (await read('/contacts'))[0],
      (await read('/deals'))[0],
      (await read(`/deals/${deal.id}/timeline`))[0],
      (await read(`/dashboard?today=${TODAY}`)).recent[0],
    ]) {
      expect(record).toMatchObject(credited);
      expect(record).not.toHaveProperty('addedById');
      expect(record).not.toHaveProperty('updatedById');
    }
  });

  it('ignores who a request says it is from', async () => {
    const org = await asDana.org({ addedBy: noah, addedById: NOAH.id, updatedById: NOAH.id });
    expect(org).toMatchObject({ addedBy: dana, updatedBy: dana });
    const res = await asNoah.http().patch(`/api/organizations/${org.id}`).send({ name: 'B', updatedById: DANA.id });
    expect(res.body).toMatchObject({ addedBy: dana, updatedBy: noah });
  });

  it('records who edits each kind of record, and keeps who added it', async () => {
    const deal = await asDana.deal(orgId);
    const activity = await asDana.activity({ dealId: deal.id, followUpOn: TODAY });
    const edited = { addedBy: dana, updatedBy: noah };
    expect((await patch(`/organizations/${orgId}`, { name: 'New name' })).body).toMatchObject(edited);
    expect((await patch(`/contacts/${contactId}`, { firstName: 'Dee' })).body).toMatchObject(edited);
    expect((await patch(`/deals/${deal.id}`, { value: 5 })).body).toMatchObject(edited);
    expect((await patch(`/activities/${activity.id}`, { done: true })).body).toMatchObject(edited);
  });

  it('records who adds, edits, archives and restores a product', async () => {
    const product = await asDana.product({ addedById: NOAH.id, updatedById: NOAH.id });
    expect(product).toMatchObject({ addedBy: dana, updatedBy: dana });
    for (const change of [{ unitPriceCents: 5 }, { archived: true }, { archived: false }]) {
      const as = async (who: ReturnType<typeof api>) =>
        (
          await who
            .http()
            .patch(`/api/products/${product.id}`)
            .send({ ...change, updatedById: 'x' })
            .expect(200)
        ).body;
      expect(await as(asNoah)).toMatchObject({ addedBy: dana, updatedBy: noah });
      expect(await as(asDana)).toMatchObject({ addedBy: dana, updatedBy: dana });
    }
    expect((await read('/products'))[0]).not.toHaveProperty('addedById');
  });

  it('credits a move to who moved the card, and leaves cards that only shift', async () => {
    const lower = await asDana.deal(orgId, { stage: 'new' });
    const upper = await asDana.deal(orgId, { stage: 'new' });
    const other = await asDana.deal(orgId, { stage: 'qualified' });

    await asNoah.move(lower.id, 'new', 0).expect(200);
    expect((await read(`/deals/${lower.id}`)).updatedBy).toEqual(noah);
    expect(await read(`/deals/${upper.id}`)).toMatchObject({ position: 1, updatedBy: dana });

    const moved = await asNoah.move(upper.id, 'qualified', 0).expect(200);
    expect(moved.body.deal).toMatchObject({ addedBy: dana, updatedBy: noah });
    expect(await read(`/deals/${other.id}`)).toMatchObject({ position: 1, updatedBy: dana });
    // The stage-change entry shows who moved the deal (U9).
    expect((await read(`/deals/${upper.id}/timeline`))[0]).toMatchObject({ kind: 'stage_change', addedBy: noah });
  });

  it('credits a stage changed from the form to who saved it', async () => {
    const deal = await asDana.deal(orgId, { stage: 'new' });
    const shifted = await asDana.deal(orgId, { stage: 'won' });
    await patch(`/deals/${deal.id}`, { stage: 'won', today: TODAY });
    expect((await read(`/deals/${deal.id}/timeline`))[0]).toMatchObject({ addedBy: noah, updatedBy: noah });
    expect(await read(`/deals/${shifted.id}`)).toMatchObject({ position: 1, updatedBy: dana });
  });

  it('counts unlinking a record as a change by who deleted the other', async () => {
    const deal = await asDana.deal(orgId, { contactId });
    const kept = await asDana.activity({ dealId: deal.id, contactId });
    const contactOnly = (await asDana.org({ name: 'No deals' })).id;
    const orphan = await asDana.contact({ organizationId: contactOnly });

    await asNoah.http().delete(`/api/organizations/${contactOnly}`).expect(204);
    expect(await read(`/contacts/${orphan.id}`)).toMatchObject({ organizationId: null, updatedBy: noah });

    await asNoah.http().delete(`/api/contacts/${contactId}`).expect(204);
    expect(await read(`/deals/${deal.id}`)).toMatchObject({ contactId: null, updatedBy: noah });
    expect((await read(`/deals/${deal.id}/timeline`))[0]).toMatchObject({ id: kept.id, updatedBy: noah });
  });

  it('counts a kept activity as changed when its deal is deleted', async () => {
    const deal = await asDana.deal(orgId, { contactId });
    await asDana.activity({ dealId: deal.id, contactId });
    await asNoah.http().delete(`/api/deals/${deal.id}`).expect(204);
    expect((await read(`/contacts/${contactId}/timeline`))[0]).toMatchObject({ dealId: null, updatedBy: noah });
  });

  it('counts losing a main contact as a change to the deal', async () => {
    const deal = await asDana.deal(orgId, { contactId });
    await patch(`/contacts/${contactId}`, { organizationId: null, confirmUnlink: true });
    expect(await read(`/deals/${deal.id}`)).toMatchObject({ contactId: null, updatedBy: noah });
  });
});
