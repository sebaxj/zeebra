# User Endpoints

## `/user`

### `GET /`

return **"No Page Found."**.

### `POST /`

if unique `email` and `username`, and all other fields are filled sufficiently
|- create a new user and send confirmation email.  
|  
|- else, return **"account with this email/username already exists"** or **"please fill out all fields"**.

### `DELETE /:username`

if logged in AND if logged in user `username === user`.  
|- delete a user with `id#`.  
|  
|- else, return **"access denied"**.

### `PUT /:username?[QUERY_STRING]`

if logged in  
|- update user information with any body of request which is different than the user information in the databse.  
|  
|- else, return **"access denied"**.

### `GET /:username`

if getting restricted info
|- if logged in  
|-- return all information.  
|-- else, return **"access denied"**.
|- else, if user exists
|-- return info
|- else, return **"user doesn't exist"**

---

[DEV ONLY]

### `GET /all`

if logged in AND if `user` has admin level access.  
|- return all users.  
|  
|- else, return **"access denied"**.

### `DELETE /all` **[DANGEROUS]**

if logged in AND if `user` has admin access.  
|- delete all users.  
|  
|- else, return **"access denied"**.
