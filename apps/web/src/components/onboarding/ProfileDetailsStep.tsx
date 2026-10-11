export interface ProfileDetails {
  firstName: string;
  lastName: string;
  profilePictureUrl: string;
}

interface ProfileDetailsStepProps {
  values: ProfileDetails;
  onChange: (patch: Partial<ProfileDetails>) => void;
}

function ProfileDetailsStep({ values, onChange }: ProfileDetailsStepProps) {
  return (
    <section aria-label="Your details" className="grid gap-4">
      <label className="grid gap-2">
        First name
        <input
          required
          maxLength={50}
          autoComplete="given-name"
          value={values.firstName}
          onChange={(event) => onChange({ firstName: event.target.value })}
        />
      </label>
      <label className="grid gap-2">
        Last name
        <input
          required
          maxLength={50}
          autoComplete="family-name"
          value={values.lastName}
          onChange={(event) => onChange({ lastName: event.target.value })}
        />
      </label>
      <label className="grid gap-2">
        Profile picture URL (optional)
        <input
          type="url"
          maxLength={2048}
          value={values.profilePictureUrl}
          onChange={(event) =>
            onChange({ profilePictureUrl: event.target.value })
          }
        />
      </label>
      <button type="submit">Choose a team</button>
    </section>
  );
}

export default ProfileDetailsStep;
