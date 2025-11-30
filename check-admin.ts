
import { db } from "./server/db";
import { users } from "./shared/schema";

async function checkSuperAdmin() {
  try {
    const allUsers = await db.select().from(users);
    
    console.log("\n=== כל המשתמשים במערכת ===");
    console.log(`סה"כ משתמשים: ${allUsers.length}\n`);
    
    allUsers.forEach((user, index) => {
      console.log(`${index + 1}. שם משתמש: ${user.username}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   מנהל רגיל: ${user.isAdmin ? 'כן ✓' : 'לא ✗'}`);
      console.log(`   מנהל ראשי: ${user.isSuperAdmin ? 'כן ✓✓' : 'לא ✗'}`);
      console.log('');
    });
    
    const superAdmin = allUsers.find(u => u.isSuperAdmin);
    if (superAdmin) {
      console.log(`✅ יש מנהל ראשי במערכת: ${superAdmin.username}`);
    } else {
      console.log('❌ אין מנהל ראשי במערכת');
      if (allUsers.length > 0) {
        console.log(`\n💡 אם תרצה להפוך את ${allUsers[0].username} למנהל ראשי,`);
        console.log('   תוכל להריץ: npm run make-super-admin');
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error('שגיאה:', error);
    process.exit(1);
  }
}

checkSuperAdmin();
