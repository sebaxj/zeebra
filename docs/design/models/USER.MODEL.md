# User Schema

```typescript
{
username: string (unique),
password: string (unique),
	=> needs to be encrypted with bcrypt,
email: string (unique),
	=> send confimation email on sign up,
firstName: string,
lastName: string,
DOB: string,
location: string (default is null),
gender: string (default is null),
sexualOrientation: string (default is null),
}
```
