declare module 'bcryptjs' {
  const bcrypt: {
    hash(value: string, saltRounds: number): Promise<string>;
    compare(value: string, hashedValue: string): Promise<boolean>;
  };

  export default bcrypt;
}
