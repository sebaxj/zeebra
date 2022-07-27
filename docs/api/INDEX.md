# Index Endpoints

## `/`

### `GET /`

if logged in  
|- display homescreen.  
|  
|- else, display login/signup screen.

**request:** none
**response:** 200 OK and information to display in login and signup screen (TODO: finish this)

### `GET /filter?q=[QUERY_STRING]`

if logged in  
|- display homescreen with filters.  
|  
|- else, **"access denied"**

**request:** query string containing filters concatenated with '+'  
**response:** 200 OK and information to display on the map
