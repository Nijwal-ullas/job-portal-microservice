export type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';
export type UserAccountStatus = 'ACTIVE' | 'SUSPENDED';

interface UserProps {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  accountStatus?: UserAccountStatus;
  suspensionReason?: string | null;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  static create(props: UserProps): User {
    if (!props.name.trim()) {
      throw new Error('Name is required');
    }

    if (!props.email.trim()) {
      throw new Error('Email is required');
    }

    if (!props.password) {
      throw new Error('Password is required');
    }

    return new User({
      ...props,
      name: props.name.trim(),
      email: props.email.trim().toLowerCase(),
      accountStatus: props.accountStatus ?? 'ACTIVE',
      suspensionReason: props.suspensionReason ?? null,
    });
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get password(): string {
    return this.props.password;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get accountStatus(): UserAccountStatus {
    return this.props.accountStatus ?? 'ACTIVE';
  }

  get suspensionReason(): string | null {
    return this.props.suspensionReason ?? null;
  }
}
