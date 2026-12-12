import crypto from 'crypto';
import { Prisma } from '@prisma/client';

/**
 * Stateful Prisma test double for fast HTTP/unit tests of Express routes and services.
 * Not a substitute for PostgreSQL integration tests in tests/integration/.
 */
export function createFakePrisma() {
  const users = [];
  const events = [];
  const bookings = [];
  const emailOtpChallenges = [];

  const clone = (obj) => {
    if (obj === null || obj === undefined) return obj;
    if (obj instanceof Prisma.Decimal) return new Prisma.Decimal(obj.toString());
    if (obj instanceof Date) return new Date(obj.getTime());
    if (Array.isArray(obj)) return obj.map(clone);
    if (typeof obj === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(obj)) out[k] = clone(v);
      return out;
    }
    return obj;
  };

  const matchesWhere = (row, where = {}) => {
    for (const [key, cond] of Object.entries(where)) {
      if (key === 'OR' && Array.isArray(cond)) {
        if (!cond.some((sub) => matchesWhere(row, sub))) return false;
        continue;
      }
      if (key === 'AND' && Array.isArray(cond)) {
        if (!cond.every((sub) => matchesWhere(row, sub))) return false;
        continue;
      }
      const val = row[key];
      if (cond && typeof cond === 'object' && !(cond instanceof Date) && !(cond instanceof Prisma.Decimal)) {
        if ('equals' in cond && val !== cond.equals) return false;
        if ('contains' in cond) {
          const hay = String(val ?? '');
          const needle = String(cond.contains ?? '');
          if (cond.mode === 'insensitive') {
            if (!hay.toLowerCase().includes(needle.toLowerCase())) return false;
          } else if (!hay.includes(needle)) return false;
        }
        if ('gte' in cond) {
          const a = val instanceof Prisma.Decimal ? Number(val) : val instanceof Date ? val.getTime() : val;
          const b = cond.gte instanceof Prisma.Decimal ? Number(cond.gte) : cond.gte instanceof Date ? cond.gte.getTime() : cond.gte;
          if (a < b) return false;
        }
        if ('gt' in cond) {
          const a = val instanceof Prisma.Decimal ? Number(val) : val instanceof Date ? val.getTime() : val;
          const b = cond.gt instanceof Prisma.Decimal ? Number(cond.gt) : cond.gt instanceof Date ? cond.gt.getTime() : cond.gt;
          if (a <= b) return false;
        }
        if ('lte' in cond) {
          const a = val instanceof Prisma.Decimal ? Number(val) : val instanceof Date ? val.getTime() : val;
          const b = cond.lte instanceof Prisma.Decimal ? Number(cond.lte) : cond.lte instanceof Date ? cond.lte.getTime() : cond.lte;
          if (a > b) return false;
        }
        if ('lt' in cond) {
          const a = val instanceof Prisma.Decimal ? Number(val) : val instanceof Date ? val.getTime() : val;
          const b = cond.lt instanceof Prisma.Decimal ? Number(cond.lt) : cond.lt instanceof Date ? cond.lt.getTime() : cond.lt;
          if (a >= b) return false;
        }
        if ('in' in cond && !cond.in.includes(val)) return false;
        if ('not' in cond && val === cond.not) return false;
      } else if (val !== cond) {
        return false;
      }
    }
    return true;
  };

  const applyOrderBy = (list, orderBy) => {
    if (!orderBy) return list;
    const entries = Array.isArray(orderBy) ? orderBy : [orderBy];
    return [...list].sort((a, b) => {
      for (const spec of entries) {
        const [field, dir] = Object.entries(spec)[0];
        const va = a[field] instanceof Prisma.Decimal ? Number(a[field]) : a[field] instanceof Date ? a[field].getTime() : a[field];
        const vb = b[field] instanceof Prisma.Decimal ? Number(b[field]) : b[field] instanceof Date ? b[field].getTime() : b[field];
        if (va < vb) return dir === 'desc' ? 1 : -1;
        if (va > vb) return dir === 'desc' ? -1 : 1;
      }
      return 0;
    });
  };

  const selectFields = (row, select) => {
    if (!row) return null;
    if (!select) return clone(row);
    const out = {};
    for (const [k, v] of Object.entries(select)) {
      if (v === true) out[k] = clone(row[k]);
    }
    return out;
  };

  const api = {
    _store: { users, events, bookings, emailOtpChallenges },

    user: {
      findUnique: async ({ where, select }) => {
        const found = users.find((u) => (where.id && u.id === where.id) || (where.email && u.email === where.email) || (where.googleId && u.googleId === where.googleId));
        return selectFields(found, select);
      },
      findMany: async ({ where, orderBy, select } = {}) => {
        let res = where ? users.filter((u) => matchesWhere(u, where)) : [...users];
        res = applyOrderBy(res, orderBy);
        return res.map((u) => selectFields(u, select));
      },
      count: async ({ where } = {}) => (where ? users.filter((u) => matchesWhere(u, where)).length : users.length),
      create: async ({ data, select }) => {
        if (users.some((u) => u.email === data.email)) {
          const err = new Error('Unique constraint failed on the fields: (`email`)');
          err.code = 'P2002';
          err.meta = { target: ['email'] };
          throw err;
        }
        if (data.googleId && users.some((u) => u.googleId === data.googleId)) {
          const err = new Error('Unique constraint failed on the fields: (`googleId`)');
          err.code = 'P2002';
          err.meta = { target: ['googleId'] };
          throw err;
        }
        const now = new Date();
        const record = {
          id: data.id || crypto.randomUUID(),
          name: data.name,
          email: data.email,
          password: data.password ?? null,
          googleId: data.googleId ?? null,
          profileImage: data.profileImage ?? null,
          authProvider: data.authProvider || 'LOCAL',
          role: data.role || 'USER',
          createdAt: now,
          updatedAt: now,
        };
        users.push(record);
        return selectFields(record, select);
      },
      update: async ({ where, data, select }) => {
        const idx = users.findIndex((u) => u.id === where.id || u.email === where.email);
        if (idx === -1) throw new Error('User not found');
        if (data.googleId && users.some((u, i) => i !== idx && u.googleId === data.googleId)) {
          const err = new Error('Unique constraint failed on the fields: (`googleId`)');
          err.code = 'P2002';
          err.meta = { target: ['googleId'] };
          throw err;
        }
        users[idx] = { ...users[idx], ...data, updatedAt: new Date() };
        return selectFields(users[idx], select);
      },
    },

    event: {
      findUnique: async ({ where, include }) => {
        const found = events.find((e) => (where.id && e.id === where.id) || (where.eventCode && e.eventCode === where.eventCode));
        if (!found) return null;
        const copy = clone(found);
        if (include?._count?.select?.bookings) {
          copy._count = { bookings: bookings.filter((b) => b.eventId === found.id).length };
        }
        return copy;
      },
      findFirst: async ({ where }) => {
        const found = events.find((e) => matchesWhere(e, where));
        return found ? clone(found) : null;
      },
      findMany: async ({ where, orderBy, skip = 0, take } = {}) => {
        let res = where ? events.filter((e) => matchesWhere(e, where)) : [...events];
        res = applyOrderBy(res, orderBy);
        if (skip) res = res.slice(skip);
        if (typeof take === 'number') res = res.slice(0, take);
        return res.map(clone);
      },
      count: async ({ where } = {}) => (where ? events.filter((e) => matchesWhere(e, where)).length : events.length),
      create: async ({ data }) => {
        if (events.some((e) => e.eventCode === data.eventCode)) {
          const err = new Error('Unique constraint failed on the fields: (`eventCode`)');
          err.code = 'P2002';
          err.meta = { target: ['eventCode'] };
          throw err;
        }
        const now = new Date();
        const record = {
          id: data.id || crypto.randomUUID(),
          eventCode: data.eventCode,
          name: data.name,
          description: data.description,
          venue: data.venue,
          category: data.category,
          dateTime: new Date(data.dateTime),
          ticketPrice: new Prisma.Decimal(data.ticketPrice),
          totalSeats: data.totalSeats,
          availableSeats: data.availableSeats,
          image: data.image ?? null,
          isDeleted: data.isDeleted ?? false,
          createdAt: now,
          updatedAt: now,
        };
        events.push(record);
        return clone(record);
      },
      update: async ({ where, data }) => {
        const idx = events.findIndex((e) => e.id === where.id);
        if (idx === -1) throw new Error('Event not found');
        if (data.eventCode && events.some((e, i) => i !== idx && e.eventCode === data.eventCode)) {
          const err = new Error('Unique constraint failed on the fields: (`eventCode`)');
          err.code = 'P2002';
          err.meta = { target: ['eventCode'] };
          throw err;
        }
        const next = { ...events[idx] };
        for (const [k, v] of Object.entries(data)) {
          if (v && typeof v === 'object' && 'increment' in v) next[k] += v.increment;
          else if (v && typeof v === 'object' && 'decrement' in v) next[k] -= v.decrement;
          else if (k === 'ticketPrice') next[k] = new Prisma.Decimal(v);
          else if (k === 'dateTime') next[k] = new Date(v);
          else next[k] = v;
        }
        next.updatedAt = new Date();
        events[idx] = next;
        return clone(next);
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (let i = 0; i < events.length; i++) {
          if (matchesWhere(events[i], where)) {
            count++;
            const next = { ...events[i] };
            for (const [k, v] of Object.entries(data)) {
              if (v && typeof v === 'object' && 'increment' in v) next[k] += v.increment;
              else if (v && typeof v === 'object' && 'decrement' in v) next[k] -= v.decrement;
              else next[k] = v;
            }
            next.updatedAt = new Date();
            events[i] = next;
          }
        }
        return { count };
      },
      delete: async ({ where }) => {
        const idx = events.findIndex((e) => e.id === where.id);
        if (idx === -1) throw new Error('Event not found');
        const [removed] = events.splice(idx, 1);
        return clone(removed);
      },
    },

    booking: {
      findUnique: async ({ where, include }) => {
        const found = bookings.find((b) => (
          (where.id && b.id === where.id) ||
          (where.razorpayOrderId && b.razorpayOrderId === where.razorpayOrderId)
        ));
        if (!found) return null;
        const copy = clone(found);
        if (include?.event) copy.event = clone(events.find((e) => e.id === found.eventId) || null);
        if (include?.user) {
          const u = users.find((x) => x.id === found.userId);
          copy.user = u ? selectFields(u, include.user.select) : null;
        }
        return copy;
      },
      findMany: async ({ where, include, orderBy, take } = {}) => {
        let res = where ? bookings.filter((b) => matchesWhere(b, where)) : [...bookings];
        res = applyOrderBy(res, orderBy);
        if (typeof take === 'number') res = res.slice(0, take);
        return res.map((b) => {
          const copy = clone(b);
          if (include?.event) copy.event = clone(events.find((e) => e.id === b.eventId) || null);
          if (include?.user) {
            const u = users.find((x) => x.id === b.userId);
            copy.user = u ? selectFields(u, include.user.select) : null;
          }
          return copy;
        });
      },
      count: async ({ where } = {}) => (where ? bookings.filter((b) => matchesWhere(b, where)).length : bookings.length),
      create: async ({ data, include }) => {
        if (data.razorpayOrderId && bookings.some((b) => b.razorpayOrderId === data.razorpayOrderId)) {
          const err = new Error('Unique constraint failed on the fields: (`razorpayOrderId`)');
          err.code = 'P2002';
          err.meta = { target: ['razorpayOrderId'] };
          throw err;
        }
        const now = new Date();
        const record = {
          id: data.id || crypto.randomUUID(),
          userId: data.userId,
          eventId: data.eventId,
          tickets: data.tickets,
          totalPrice: new Prisma.Decimal(data.totalPrice),
          status: data.status || 'CONFIRMED',
          razorpayOrderId: data.razorpayOrderId ?? null,
          razorpayPaymentId: data.razorpayPaymentId ?? null,
          paymentExpiresAt: data.paymentExpiresAt ?? null,
          ticketEmailSentAt: data.ticketEmailSentAt ?? null,
          ticketEmailClaimedAt: data.ticketEmailClaimedAt ?? null,
          bookedAt: data.bookedAt || now,
          cancelledAt: data.cancelledAt ?? null,
          createdAt: now,
          updatedAt: now,
        };
        bookings.push(record);
        const copy = clone(record);
        if (include?.event) copy.event = clone(events.find((e) => e.id === record.eventId) || null);
        if (include?.user) {
          const user = users.find((item) => item.id === record.userId);
          copy.user = user ? selectFields(user, include.user.select) : null;
        }
        return copy;
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (let i = 0; i < bookings.length; i++) {
          if (matchesWhere(bookings[i], where)) {
            count++;
            bookings[i] = { ...bookings[i], ...data, updatedAt: new Date() };
          }
        }
        return { count };
      },
      aggregate: async ({ where } = {}) => {
        const matched = where ? bookings.filter((b) => matchesWhere(b, where)) : bookings;
        let sumTickets = 0;
        let sumPrice = new Prisma.Decimal(0);
        for (const b of matched) {
          sumTickets += b.tickets;
          sumPrice = sumPrice.plus(b.totalPrice);
        }
        return { _sum: { tickets: sumTickets, totalPrice: sumPrice } };
      },
    },

    emailOtpChallenge: {
      findFirst: async ({ where, orderBy } = {}) => {
        let res = emailOtpChallenges.filter((row) => matchesWhere(row, where));
        res = applyOrderBy(res, orderBy);
        return res.length ? clone(res[0]) : null;
      },
      count: async ({ where } = {}) => (
        where ? emailOtpChallenges.filter((row) => matchesWhere(row, where)).length : emailOtpChallenges.length
      ),
      create: async ({ data }) => {
        const record = {
          id: data.id || crypto.randomUUID(),
          email: data.email,
          purpose: data.purpose,
          name: data.name ?? null,
          passwordHash: data.passwordHash ?? null,
          userId: data.userId ?? null,
          otpHash: data.otpHash,
          attempts: data.attempts ?? 0,
          expiresAt: new Date(data.expiresAt),
          consumedAt: data.consumedAt ?? null,
          createdAt: data.createdAt || new Date(),
        };
        emailOtpChallenges.push(record);
        return clone(record);
      },
      update: async ({ where, data }) => {
        const idx = emailOtpChallenges.findIndex((row) => row.id === where.id);
        if (idx === -1) throw new Error('OTP challenge not found');
        emailOtpChallenges[idx] = { ...emailOtpChallenges[idx], ...data };
        return clone(emailOtpChallenges[idx]);
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (let i = 0; i < emailOtpChallenges.length; i++) {
          if (!matchesWhere(emailOtpChallenges[i], where)) continue;
          count++;
          const next = { ...emailOtpChallenges[i] };
          for (const [key, value] of Object.entries(data)) {
            if (value && typeof value === 'object' && 'increment' in value) {
              next[key] += value.increment;
            } else {
              next[key] = value;
            }
          }
          emailOtpChallenges[i] = next;
        }
        return { count };
      },
    },

    $queryRaw: async (strings, ...values) => {
      const sql = strings.join('?');
      if (sql.includes('FROM "events"') && sql.includes('FOR UPDATE')) {
        const eventId = values[0];
        const found = events.find((e) => e.id === eventId);
        return found ? [clone(found)] : [];
      }
      if (sql.includes('FROM "bookings"') && sql.includes('FOR UPDATE')) {
        const bookingId = values[0];
        const found = bookings.find((b) => b.id === bookingId);
        return found ? [clone(found)] : [];
      }
      return [];
    },

    $transaction: async (fn) => fn(api),
  };

  return api;
}
