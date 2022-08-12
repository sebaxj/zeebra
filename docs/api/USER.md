# User Endpoints

## `/user`

### `POST /register`

if unique `email` and `username`, and all other fields are filled sufficiently
|- create a new user and send confirmation email.  
|  
|- else, return **"account with this email/username already exists"** or **"please fill out all fields"**.

**request:** account information body
**response:** 201 OK

### `GET /login`

if `username` and `password`, and password can be validated
|- login user and return a session cookie.  
|  
|- else, return **"no user with this username and or password can be found"**

**request:** `username` and `password`  
**response:** 200 OK

### `GET /logout`

remove session cookie and redirect to the login page

**request:** none  
**response:** 200 OK

### `PUT /:username`

if logged in  
|- update user information (not password) with any body of request which is different than the user information in the databse.  
|  
|- else, return **"access denied"**.

**request:** username and information body  
**response:** 200 OK

### `PUT /password/:username`

if logged in  
|- update user password with body of request which is different than the user password in the databse.  
|  
|- else, return **"access denied"**.

### `PUT /follow/:username`

if logged in  
|- add user to list of followed users.
|  
|- else, return **"access denied"**.

**request:** username  
**response:** 200 OK

### `PUT /unfollow/:username`

if logged in  
|- remove user from list of followed users.
|  
|- else, return **"access denied"**.

**request:** username  
**response:** 200 OK

### `PUT /block/:username`

if logged in  
|- add user to list of blocked users.
|  
|- else, return **"access denied"**.

**request:** username  
**response:** 200 OK

### `PUT /unblock/:username`

if logged in  
|- remove user from list of blocked users.
|  
|- else, return **"access denied"**.

**request:** username  
**response:** 200 OK

### `DELETE /:username`

if logged in AND if logged in user `username === user`.  
|- delete a user with `id#`.  
|  
|- else, return **"access denied"**.

**request:** username
**response:** 200 OK

### `GET /:username`

if getting restricted info
|- if logged in  
|-- return all information.  
|-- else, return **"access denied"**.
|- else, if user exists
|-- return info
|- else, return **"user doesn't exist"**

**request:** username  
**response:** 200 OK
