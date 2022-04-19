# Index Endpoints

## `/`

### `GET /`

if logged in  
|- display homescreen.  
|  
|- else, display login/signup screen.

### `GET /filter/[QUERY_STRING]`

if logged in  
|- display homescreen with filters.  
|  
|- else, **"access denied"**
