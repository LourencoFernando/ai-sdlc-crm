import { planMove, insertAtTop, shifts } from './positions';

describe('moving a card (P4)', () => {
  const col = [1, 2, 3, 4];

  it('moves within a column, up and down, to the top and the end', () => {
    expect(planMove({ from: col, to: col, sameColumn: true }, 3, 1)).toMatchObject({
      from: [1, 3, 2, 4],
      changed: true,
    });
    expect(planMove({ from: col, to: col, sameColumn: true }, 1, 2)).toMatchObject({
      from: [2, 3, 1, 4],
      changed: true,
    });
    expect(planMove({ from: col, to: col, sameColumn: true }, 4, 0)).toMatchObject({ from: [4, 1, 2, 3] });
    expect(planMove({ from: col, to: col, sameColumn: true }, 1, 3)).toMatchObject({ from: [2, 3, 4, 1] });
  });

  it('changes nothing when dropped where it started', () => {
    const r = planMove({ from: col, to: col, sameColumn: true }, 2, 1);
    expect(r.changed).toBe(false);
    expect(r.from).toEqual(col);
  });

  it('moves to the top, middle and end of another column, and to an empty one', () => {
    const other = [7, 8, 9];
    expect(planMove({ from: col, to: other, sameColumn: false }, 2, 0)).toEqual({
      from: [1, 3, 4],
      to: [2, 7, 8, 9],
      changed: true,
    });
    expect(planMove({ from: col, to: other, sameColumn: false }, 2, 1).to).toEqual([7, 2, 8, 9]);
    expect(planMove({ from: col, to: other, sameColumn: false }, 2, 3).to).toEqual([7, 8, 9, 2]);
    expect(planMove({ from: col, to: [], sameColumn: false }, 2, 0).to).toEqual([2]);
  });

  it('puts the card at the end when the index is past it', () => {
    expect(planMove({ from: col, to: [7], sameColumn: false }, 2, 99).to).toEqual([7, 2]);
    expect(planMove({ from: col, to: col, sameColumn: true }, 1, 99).from).toEqual([2, 3, 4, 1]);
  });

  it('puts a new or newly closed deal at the top', () => {
    expect(insertAtTop([5, 6], 9)).toEqual([9, 5, 6]);
    expect(insertAtTop([5, 9, 6], 9)).toEqual([9, 5, 6]);
  });
});

describe('which cards shift', () => {
  const placed = (...ids: number[]) => ids.map((id, position) => ({ id, position }));

  it('groups the cards that shift alike, and leaves out those already in place', () => {
    expect(shifts(placed(1, 2, 3, 4), [[1, 9, 2, 3, 4]])).toEqual([{ by: 1, ids: [2, 3, 4] }]);
    expect(shifts(placed(1, 2, 3), [[1, 2, 3]])).toEqual([]);
  });

  it('covers both columns of a move', () => {
    const cards = [...placed(1, 2, 3).filter((c) => c.id !== 1), ...placed(7, 8)];
    expect(
      shifts(cards, [
        [2, 3],
        [1, 7, 8],
      ]),
    ).toEqual([
      { by: -1, ids: [2, 3] },
      { by: 1, ids: [7, 8] },
    ]);
  });

  it('closes the gaps that deleted deals left', () => {
    const cards = [
      { id: 1, position: 0 },
      { id: 2, position: 3 },
      { id: 3, position: 4 },
      { id: 4, position: 9 },
    ];
    expect(shifts(cards, [[1, 2, 3, 4]])).toEqual([
      { by: -2, ids: [2, 3] },
      { by: -6, ids: [4] },
    ]);
  });
});
