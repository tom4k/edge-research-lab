'use client';

import React, { useState } from 'react';
import { NEW_PROFILE } from '@/lib/roles';
import { AdminUser, Person, UserRole } from '@/lib/types';

/** Role of a login, and for a Lab Member the People profile it may edit. Submits `role` and `personId`. */
export function AccountRoleFields({ account, people, users }: { account: AdminUser; people: Person[]; users: AdminUser[] }) {
  const [role, setRole] = useState<UserRole>(account.role);
  const taken = new Set(users.filter((u) => u.id !== account.id).map((u) => u.personId));

  return (
    <>
      <div className="field span-2">
        <label htmlFor="account-role">Role</label>
        <select className="select" id="account-role" name="role" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
          <option value="member">Lab Member (own profile and own work only)</option>
          <option value="admin">Admin (Content & Settings)</option>
          <option value="superadmin">Super Admin (Content + User Management)</option>
        </select>
      </div>
      {role === 'member' && (
        <div className="field span-2">
          <label htmlFor="account-person">Their People profile</label>
          <select
            className="select"
            id="account-person"
            name="personId"
            defaultValue={account.personId ?? (account.role !== 'member' || account.canCreateProfile ? NEW_PROFILE : '')}
            required
          >
            <option value="" disabled>Their profile was deleted. Choose what happens next</option>
            {!account.personId && <option value={NEW_PROFILE}>They create it when they first sign in</option>}
            {people.map((person) => (
              <option key={person.id} value={person.id} disabled={taken.has(person.id)}>
                {person.name} ({person.role}{person.hidden ? ', hidden now' : ''}){taken.has(person.id) ? ', already has a login' : ''}
              </option>
            ))}
          </select>
          <small style={{ color: 'var(--muted)' }}>Already on the People page? Choose their entry, so they are not listed twice.</small>
        </div>
      )}
    </>
  );
}
