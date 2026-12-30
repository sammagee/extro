export interface IContact {
  firstName?: string
  lastName?: string
}

export default class Contact implements IContact {
  public firstName?: string
  public lastName?: string

  constructor(
    firstName: string,
    lastName: string,
    public recordId?: number
  ) {
    this.firstName = firstName
    this.lastName = lastName
  }

  public getFullName(): string {
    return `${this.firstName} ${this.lastName}`.trim()
  }

  public getInitials(): string {
    return [this.firstName, this.lastName]
      .map((name) => Array.from(name?.trim() || '')[0] || '')
      .join('')
      .toUpperCase()
  }
}
