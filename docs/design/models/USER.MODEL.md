# User Schema

```typescript
{
id: MongoDB ID (unique),
username: string (unique),
password: string,
	=> needs to be encrypted with bcrypt,
email: string (unique),
	=> send confimation email on sign up,
firstName: string,
lastName: string,
DOB: string,
location: string (default is null),
following: array of strings of usernames,
followers: array of strings of usernames,
personal_posts: array of post ID's,
liked_posts: array of post ID's,
saved_posts: array of post ID's
}
```
