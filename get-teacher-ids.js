// Script to get teacher IDs from custom login API
// Run this in a browser console or Node.js environment

async function getTeacherIds() {
  const teachers = [
    { username: 'teacher1', password: 'teacher123' },
    { username: 'teacher2', password: 'teacher123' },
    { username: 'teacher3', password: 'teacher123' },
    { username: 'teacher4', password: 'teacher123' },
    { username: 'teacher5', password: 'teacher123' },
    { username: 'teacher6', password: 'teacher123' },
    { username: 'teacher7', password: 'teacher123' },
    { username: 'teacher8', password: 'teacher123' },
    { username: 'teacher9', password: 'teacher123' },
    { username: 'teacher10', password: 'teacher123' },
    { username: 'teacher11', password: 'teacher123' },
    { username: 'teacher12', password: 'teacher123' },
  ];

  console.log('Teacher IDs from custom login:');
  console.log('==============================');

  for (const teacher of teachers) {
    try {
      const response = await fetch('/api/auth/custom-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: teacher.username,
          password: teacher.password,
          role: 'teacher',
        }),
      });

      const data = await response.json();
      
      if (data.userId) {
        console.log(`${teacher.username}: ${data.userId}`);
      } else {
        console.log(`${teacher.username}: Error - ${data.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.log(`${teacher.username}: Network error - ${error.message}`);
    }
  }
}

// Run the function
getTeacherIds();